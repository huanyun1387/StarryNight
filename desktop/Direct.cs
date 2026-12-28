using System;
using System.IO;
using System.Drawing;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace Nocturne {
    // Only the leading methods used here, in the native IDComposition vtable order.
    [ComImport,Guid("C37EA93A-E7AA-450D-B16F-9746CB0407F3"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IDesktopDevice {
        void Commit();
        void WaitForCommitCompletion();
        void GetFrameStatistics(IntPtr statistics);
        void CreateTargetForHwnd(IntPtr hwnd,[MarshalAs(UnmanagedType.Bool)] bool above,out IDesktopTarget target);
        void CreateVisual(out IDesktopVisual visual);
    }
    [ComImport,Guid("EACDD04C-117E-4E17-88F4-D1B12B0E3D89"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IDesktopTarget { void SetRoot(IDesktopVisual visual); }
    [ComImport,Guid("4D93059D-097B-4651-9A60-F0F25116E2F3"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IDesktopVisual {
        void SetOffsetXAnimation(IntPtr animation);
        void SetOffsetX(float x);
        void SetOffsetYAnimation(IntPtr animation);
        void SetOffsetY(float y);
    }
    internal sealed class Surface : IDisposable {
        [DllImport("d3d11.dll")] static extern int D3D11CreateDevice(IntPtr adapter,int driver,IntPtr software,uint flags,IntPtr levels,uint count,uint sdk,out IntPtr device,out uint selected,out IntPtr context);
        [DllImport("dcomp.dll")] static extern int DCompositionCreateDevice(IntPtr dxgi,ref Guid iid,out IDesktopDevice result);
        IDesktopDevice device;
        IDesktopTarget target;
        IDesktopVisual visual;
        public void Attach(IntPtr window){
            IntPtr d3d=IntPtr.Zero,dxgi=IntPtr.Zero,context=IntPtr.Zero;
            uint selected;
            try{
                Marshal.ThrowExceptionForHR(D3D11CreateDevice(IntPtr.Zero,1,IntPtr.Zero,0x20,IntPtr.Zero,0,7,out d3d,out selected,out context));
                var iid=new Guid("54ec77fa-1377-44e6-8c32-88fd5f44c84c");
                Marshal.ThrowExceptionForHR(Marshal.QueryInterface(d3d,ref iid,out dxgi));
                iid=typeof(IDesktopDevice).GUID;
                Marshal.ThrowExceptionForHR(DCompositionCreateDevice(dxgi,ref iid,out device));
                device.CreateTargetForHwnd(window,true,out target);
                device.CreateVisual(out visual);
                target.SetRoot(visual);
                device.Commit();
            } finally {
                if(dxgi!=IntPtr.Zero)Marshal.Release(dxgi);
                if(context!=IntPtr.Zero)Marshal.Release(context);
                if(d3d!=IntPtr.Zero)Marshal.Release(d3d);
            }
        }
        public void Crop(int x,int y){
            if(visual==null)return;
            visual.SetOffsetX(-x);visual.SetOffsetY(-y);
            device.Commit();
        }
        public void Connect(CoreWebView2CompositionController controller) {
            controller.RootVisualTarget=visual;
            device.Commit();
        }
        public void Dispose(){
            if(visual!=null){Marshal.ReleaseComObject(visual);visual=null;}
            if(target!=null){Marshal.ReleaseComObject(target);target=null;}
            if(device!=null){Marshal.ReleaseComObject(device);device=null;}
        }
    }
    // A retained DirectComposition tree lets Chromium present directly to DWM.
    // There is no per-frame bitmap capture, browser readback or WPF image copy.
    internal sealed partial class DirectWindow : Form {
        readonly Surface surface=new Surface();
        CoreWebView2CompositionController controller;
        CoreWebView2 core;
        bool stopped,inspecting,pinned,changing,tracking,ready,placing;
        Rectangle span,bounds;
        string lastInk;
        internal bool Failed;
        string desktop="[]";
        [StructLayout(LayoutKind.Sequential)] struct Tracking {
            public int size,flags; public IntPtr hwnd; public uint hover;
        }
        [DllImport("user32.dll")] static extern bool TrackMouseEvent(ref Tracking data);
        [DllImport("user32.dll")] static extern IntPtr SetCursor(IntPtr value);
        [DllImport("user32.dll")] static extern int GetSystemMetrics(int index);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int w,int height,uint flags);
        [DllImport("user32.dll")] static extern bool SystemParametersInfo(uint action,uint n,ref Area area,uint options);
        [StructLayout(LayoutKind.Sequential)] struct Area {public int left,top,right,bottom;}
        protected override CreateParams CreateParams {
            get { var p=base.CreateParams;p.ExStyle|=0x00200000;return p; } // WS_EX_NOREDIRECTIONBITMAP
        }
        protected override void OnPaintBackground(PaintEventArgs e){}
        protected override void OnPaint(PaintEventArgs e){}
#if QA
        protected override bool ShowWithoutActivation { get {return true;} }
#else
        protected override bool ShowWithoutActivation { get {return Boot.Hidden;} }
#endif
        internal DirectWindow() {
            Text=Boot.Caption;AutoScaleMode=AutoScaleMode.None;
            if(Boot.Hidden)ShowInTaskbar=false;
            FormBorderStyle=FormBorderStyle.None;StartPosition=FormStartPosition.Manual;
            Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            Bounds=Screen.PrimaryScreen.WorkingArea;
#if QA
            ShowInTaskbar=false;
#endif
            Shown+=Initialize;
            Deactivate+=(s,e)=>{
                if(!ready||stopped)return;
                if(Capture)Capture=false;
                if(inspecting){if(!pinned)TopMost=false;Tell("inspect:leave");}
                Tell("dismiss");
            };
            Activated+=(s,e)=>FocusPage();
            Resize+=(s,e)=>{if(!stopped&&controller!=null)ResizeSurface();};
        }
        protected override void OnHandleCreated(EventArgs e) {
            base.OnHandleCreated(e);
            if(!ready)ApplyRegion(CreateRectRgn(0,0,1,1));
        }
        protected override void OnFormClosed(FormClosedEventArgs e){
            stopped=true;
            if(controller!=null){controller.Close();controller=null;core=null;}
            surface.Dispose();
            base.OnFormClosed(e);
        }
        void FocusPage(){
#if !QA
            if(ready&&!stopped&&ActiveForm==this&&controller!=null)controller.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
#endif
        }
        void ResizeSurface(){
            if(controller==null||stopped)return;
            if(WindowState==FormWindowState.Minimized){controller.IsVisible=false;return;}
            if(!placing&&span.Width>0&&bounds.Width>0){
                // Keep the WebView coordinate system stable. The actual native
                // window occupies only the bounds of the visible brush marks.
                // A composition controller does not move its root visual when
                // Bounds.X or Y changes. Apply the crop to the actual DComp tree.
                var full=new Rectangle(0,0,span.Width,span.Height);
                if(controller.Bounds!=full)controller.Bounds=full;
                surface.Crop(bounds.X,bounds.Y);
                controller.NotifyParentWindowPositionChanged();
                controller.IsVisible=true;
            }
        }
        void FitDesktop(){
            if(stopped||!IsHandleCreated)return;
            int x=GetSystemMetrics(76),y=GetSystemMetrics(77),w=GetSystemMetrics(78),h=GetSystemMetrics(79);
            if(w<1||h<1)return;
            var work=new Area();
            if(!SystemParametersInfo(48,0,ref work,0)){
                work.right=GetSystemMetrics(0);work.bottom=GetSystemMetrics(1);
            }
            int spanWidth=w,spanHeight=h;
            // The swap chain stays at one size through the inspection.
            // Only the ink hit region expands. Web content uses the work
            // area below to place controls above the taskbar.
            if(work.right<=work.left||work.bottom<=work.top)return;
            desktop=String.Format(CultureInfo.InvariantCulture,
                "[{0},{1},{2},{3},{4},{5},{6},{7}]",w,h,work.left-x,work.top-y,work.right-x,work.bottom-y,spanWidth,spanHeight);
            span=new Rectangle(x,y,w,h);
            bounds=Rectangle.Empty;
            Place(new Rectangle(0,0,w,h));
            if(ready&&!inspecting&&lastInk!=null)Shape(lastInk);
            Tell("desktop:"+desktop);
        }
        void Place(Rectangle next){
            if(bounds==next)return;
            bounds=next;placing=true;
            try{
                SetWindowPos(Handle,IntPtr.Zero,span.Left+next.Left,span.Top+next.Top,next.Width,next.Height,0x0014);
            }finally{placing=false;}
            ResizeSurface();
        }
        protected override void WndProc(ref Message m){
            int msg=m.Msg;
            if(!stopped && msg==Boot.Wake){
                WindowState=FormWindowState.Normal;Tell("show");Activate();FocusPage();return;
            }
            if(!stopped&&!changing&&IsHandleCreated&&(msg==0x007E||msg==0x02E0||(msg==0x001A&&m.WParam.ToInt64()==47))){
                changing=true;
                BeginInvoke(new Action(()=>{FitDesktop();changing=false;}));
            }
            if(!stopped && controller!=null && ready) {
                if(msg>=0x200 && msg<=0x20e){
                    int w=(int)m.WParam.ToInt64(),l=(int)m.LParam.ToInt64();
                    var pt=new Point((short)l,(short)(l>>16));
                    bool wheel=msg==0x20a||msg==0x20e;
                    bool down=msg==0x201||msg==0x204||msg==0x207||msg==0x20b;
                    bool up=msg==0x202||msg==0x205||msg==0x208||msg==0x20c;
                    if(wheel)pt=PointToClient(pt);
                    pt.Offset(bounds.X,bounds.Y);
                    if(down){FocusPage();
#if !QA
                        Capture=true;
#endif
                    }
                    if(msg==0x200&&Capture&&(w&0x73)==0)Capture=false;
                    if(!tracking && msg==0x200){
                        var data=new Tracking{size=Marshal.SizeOf(typeof(Tracking)),flags=2,hwnd=Handle};
                        tracking=TrackMouseEvent(ref data);
                    }
                    var keys=(CoreWebView2MouseEventVirtualKeys)(w&127);
                    uint dataWord=wheel?unchecked((uint)(w>>16)):msg>=0x20b?(uint)(w>>16):0;
                    controller.SendMouseInput((CoreWebView2MouseEventKind)msg,keys,dataWord,pt);
                    if(up&&(w&0x73)==0)Capture=false;
                    return;
                }
                if(msg==0x2a3){
                    tracking=false;
                    controller.SendMouseInput(CoreWebView2MouseEventKind.Leave,CoreWebView2MouseEventVirtualKeys.None,0,Point.Empty);
                }
                if(msg==0x20&&(m.LParam.ToInt64()&65535)==1&&controller.Cursor!=IntPtr.Zero){
                    SetCursor(controller.Cursor);m.Result=(IntPtr)1;return;
                }
            }
            base.WndProc(ref m);
        }
        void Tell(string text) {
            if(!stopped&&core!=null)core.PostWebMessageAsString(text);
        }
        async void Initialize(object sender,EventArgs e) {
            try {
                FitDesktop();
                surface.Attach(Handle);
                var env=await CoreWebView2Environment.CreateAsync(null,Boot.Profile);
                if(stopped)return;
                controller=await env.CreateCoreWebView2CompositionControllerAsync(Handle);
                if(stopped){controller.Close();return;}
                controller.DefaultBackgroundColor=Color.Transparent;
                controller.AllowExternalDrop=false;
                controller.CursorChanged+=(s,a)=>{if(tracking&&!stopped)SetCursor(controller.Cursor);};
                controller.AcceleratorKeyPressed+=(s,a)=>{
                    if(a.VirtualKey==115&&a.PhysicalKeyStatus.IsMenuKeyDown!=0){
                        a.Handled=true;BeginInvoke(new Action(Close));
                    }
                };
                ResizeSurface();
                surface.Connect(controller);
                core=controller.CoreWebView2;
                await Boot.Configure(env,core,desktop,true,Close);
                if(stopped)return;
                core.WebMessageReceived+=Receive;
                core.Navigate(Boot.Address+"#desktop");
            }catch(Exception ex){
                if(!stopped){
                    Failed=true;
#if QA
                    Boot.Report(ex);
#else
                    System.Diagnostics.Trace.WriteLine(ex);
#endif
                    Close();
                }
            }
        }
        void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
            if(stopped||e.Source.Split('#')[0]!=Boot.Address)return;
            string text=e.TryGetWebMessageAsString();
            if(text.StartsWith("outline:")){ReadOutline(text.Substring(8));return;}
            if(text.StartsWith("shape:")){Shape(text.Substring(6));return;}
            switch(text){
                case "grab":if((MouseButtons&MouseButtons.Left)!=0)Capture=true;break;
                case "release":Capture=false;break;
                case "pin:1":pinned=true;TopMost=true;break;
                case "pin:0":pinned=false;TopMost=inspecting&&ActiveForm==this;break;
                case "inspect:enter":
                    if(!inspecting){
                        inspecting=true;Place(new Rectangle(0,0,span.Width,span.Height));
                        if(lastInk!=null)Shape(lastInk);
                        if(ActiveForm==this)TopMost=true;
                    }
                    break;
                case "rest:inspect":
                    if(inspecting){
                        inspecting=false;TopMost=pinned;Capture=false;
                        if(lastInk!=null)Shape(lastInk);
                    }
                    break;
                case "close":BeginInvoke(new Action(Close));break;
                case "error":Boot.Report(new Exception("未能成画"));break;
                case "ready":
                    ready=true;
#if QA
                    RunChecks();
#else
                    FocusPage();
#endif
                    break;
            }
        }

        [DllImport("gdi32.dll")] static extern IntPtr ExtCreateRegion(IntPtr transform,uint size,[In]int[] data);
        [DllImport("gdi32.dll")] static extern IntPtr CreateRectRgn(int l,int t,int r,int b);
        [DllImport("gdi32.dll")] static extern IntPtr CreatePolygonRgn([In]int[] points,int count,int fill);
        [DllImport("gdi32.dll")] static extern IntPtr CreateEllipticRgn(int l,int t,int r,int b);
        [DllImport("gdi32.dll")] static extern int CombineRgn(IntPtr dst,IntPtr src,IntPtr extra,int op);
        [DllImport("gdi32.dll")] static extern int GetRgnBox(IntPtr region,out Area rect);
        [DllImport("gdi32.dll")] static extern int OffsetRgn(IntPtr region,int x,int y);
        [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr p);
        [DllImport("user32.dll")] static extern int SetWindowRgn(IntPtr h,IntPtr region,bool redraw);
        // 0..127 still/inspection, 128..248 unfolding, 249..369 gathering.
        readonly int[][] outlines=new int[370][];
        void ApplyRegion(IntPtr region) {
            // Windows takes ownership only on success.
            if(Boot.Hidden){
                if(region!=IntPtr.Zero)DeleteObject(region);
                region=CreateRectRgn(0,0,0,0);
            }
            if(SetWindowRgn(Handle,region,true)==0 && region!=IntPtr.Zero)DeleteObject(region);
        }
        void ReadOutline(string value) {
            var fields=value.Split(',');
            if(fields.Length<5||fields.Length>20000||(fields.Length-1)%4!=0)return;
            var rects=new int[fields.Length-1];
            for(int i=0;i<rects.Length;i++)
                if(!int.TryParse(fields[i+1],out rects[i])||Math.Abs((long)rects[i])>1200)return;
            int id;
            if(int.TryParse(fields[0],out id)&&id>=0&&id<outlines.Length)outlines[id]=rects;
        }
        IntPtr InkRegion(int mode,double x,double y,double z,double sy,double pad) {
            var rects=outlines[mode];
            if(rects==null)return CreateRectRgn((int)x,(int)y,(int)(x+900*z),(int)(y+440*sy));
            var data=new int[rects.Length+8];
            data[0]=32;data[1]=1;data[2]=rects.Length/4;data[3]=rects.Length*4;
            data[4]=data[5]=Int32.MaxValue;data[6]=data[7]=Int32.MinValue;
            for(int i=0;i<rects.Length;i+=4){
                data[4]=Math.Min(data[4],data[i+8]=(int)Math.Round(x+z*(rects[i]-pad)));
                data[5]=Math.Min(data[5],data[i+9]=(int)Math.Round(y+sy*(rects[i+1]-pad*.51)));
                data[6]=Math.Max(data[6],data[i+10]=(int)Math.Round(x+z*(rects[i+2]+pad)));
                data[7]=Math.Max(data[7],data[i+11]=(int)Math.Round(y+sy*(rects[i+3]+pad*.51)));
            }
            return ExtCreateRegion(IntPtr.Zero,(uint)data.Length*4,data);
        }
        static void AddStroke(IntPtr ink,double[] xy,int start,int count,double kx,double ky){
            var points=new int[count*2];
            for(int i=0;i<points.Length;i+=2){
                points[i]=(int)Math.Round(xy[start+i]*kx);
                points[i+1]=(int)Math.Round(xy[start+i+1]*ky);
            }
            var stroke=CreatePolygonRgn(points,count,2);
            if(stroke!=IntPtr.Zero){CombineRgn(ink,ink,stroke,2);DeleteObject(stroke);}
        }
        void Shape(string geometry) {
            bool moving=geometry.StartsWith("lens,");
            if(moving!=inspecting && !(!moving&&inspecting&&geometry==lastInk))return;
            if(moving)geometry=geometry.Substring(5);
            if(moving&&geometry=="full"){ApplyRegion(IntPtr.Zero);return;}
            var fields=geometry.Split(',');
            if(moving?(fields.Length!=8&&fields.Length!=12&&fields.Length!=268&&fields.Length!=432):fields.Length<6||fields.Length>54||(fields.Length-6)%4!=0)return;
            var values=new double[fields.Length];
            for(int i=0;i<fields.Length;i++)
                if(!double.TryParse(fields[i],NumberStyles.Float,CultureInfo.InvariantCulture,out values[i])||
                    double.IsNaN(values[i])||Math.Abs(values[i])>200000)return;
            int mode=(int)values[0];
            if(mode<0||mode>=outlines.Length||values[1]<1||values[2]<1)return;
            if(moving?mode>=128:mode>=3&&mode<128)return;
            double kx=span.Width/values[1],ky=span.Height/values[2];
            double x=values[3]*kx,y=values[4]*ky,z=values[5]*kx;
            double sy=moving?values[6]*ky:z,pad=moving?values[7]:0;
            if(z<=0||z>64||sy<=0||sy>64||pad<0||pad>120)return;
            IntPtr ink=mode==2?CreateEllipticRgn((int)(x-42*z),(int)(y-42*z),(int)(x+42*z),(int)(y+42*z)):InkRegion(mode,x,y,z,sy,pad);
            if(ink==IntPtr.Zero)return;
            if(moving&&values.Length>=12&&values[10]>0&&values[10]<64&&values[11]>=0&&values[11]<120){
                var rail=InkRegion(2,values[8]*kx,values[9]*ky,values[10]*kx,values[10]*ky,values[11]);
                if(rail!=IntPtr.Zero){CombineRgn(ink,ink,rail,2);DeleteObject(rail);}
            }
            // The screen-space hulls follow the whirl and the two horizontal
            // strokes independently. Keep the original silhouette underneath.
            if(moving&&values.Length>12){
                AddStroke(ink,values,12,128,kx,ky);
                if(values.Length==432)AddStroke(ink,values,268,82,kx,ky);
            }
            for(int i=6;!moving&&i<values.Length;i+=4){
                var box=CreateRectRgn((int)(values[i]*kx),(int)(values[i+1]*ky),(int)(values[i+2]*kx),(int)(values[i+3]*ky));
                if(box!=IntPtr.Zero){CombineRgn(ink,ink,box,2);DeleteObject(box);}
            }
            if(!inspecting){
                Area box;
                if(GetRgnBox(ink,out box)<2){DeleteObject(ink);return;}
                var next=Rectangle.Intersect(new Rectangle(0,0,span.Width,span.Height),
                    Rectangle.FromLTRB(box.left,box.top,box.right,box.bottom));
                if(next.Width<1||next.Height<1){DeleteObject(ink);return;}
                lastInk=geometry;
                OffsetRgn(ink,-next.X,-next.Y);
                Place(next);
            }
            ApplyRegion(ink);
        }
    }
}
