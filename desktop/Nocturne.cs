using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Reflection;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;
using System.Windows.Interop;
using System.Windows.Threading;
using System.Windows.Input;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;

[assembly: AssemblyTitle("星夜 · Nocturne")]
[assembly: AssemblyDescription("星夜图卷")]
[assembly: AssemblyProduct("星夜")]
[assembly: AssemblyCompany("狐狸")]
[assembly: AssemblyCopyright("Copyright (c) 2026 狐狸")]
[assembly: AssemblyVersion("1.8.0.0")]
[assembly: AssemblyFileVersion("1.8.0.0")]

namespace Nocturne {
    internal static class Boot {
        internal static bool Hosted,Hidden;
        internal static string Profile {get{return Path.Combine(Data,Hosted?"SDK-Profile":"Profile");}}
        internal static string Caption {get{return Hosted?Title+" · SDK "+Process.GetCurrentProcess().Id:Title;}}
        [DllImport("kernel32.dll")] static extern IntPtr GetStdHandle(int handle);
        [DllImport("kernel32.dll")] static extern uint GetFileType(IntPtr handle);
        static bool Redirected(int stream){
            uint type=GetFileType(GetStdHandle(stream));return type==1||type==3;
        }
        #if QA
        internal const string Title = "星夜 · Nocturne QA";
#else
        internal const string Title = "星夜 · Nocturne";
#endif
        internal static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
#if QA
            "Nocturne.StarryNight.QA"
#else
            "Nocturne.StarryNight"
#endif
        );
        internal static readonly string Runtime = Path.Combine(Data, "WebView2-1.0.4443.33");
        internal static uint Wake = RegisterWindowMessage("Nocturne.0CFB3E2D.Wake");
        [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern uint RegisterWindowMessage(string name);
        [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr FindWindow(string windowClass,string title);
        [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        internal static byte[] Resource(string name) {
            using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) {
                if (stream == null) throw new FileNotFoundException(name);
                using (var output = new MemoryStream()) { stream.CopyTo(output);return output.ToArray(); }
            }
        }
        static void Materialize(string name) {
            string file=Path.Combine(Runtime,name);
            byte[] data=Resource(name);
            if (File.Exists(file) && File.ReadAllBytes(file).SequenceEqual(data)) return;
            string temp=file+"."+Guid.NewGuid().ToString("N")+".tmp";
            File.WriteAllBytes(temp,data);
            if(File.Exists(file))File.Replace(temp,file,null);else File.Move(temp,file);
        }
        static Assembly FindLibrary(object sender,ResolveEventArgs e) {
            string name = new AssemblyName(e.Name).Name;
            if(name=="Microsoft.Web.WebView2.Core" || name=="Microsoft.Web.WebView2.Wpf")
                return Assembly.LoadFrom(Path.Combine(Runtime,name+".dll"));
            return null;
        }
        internal const string Address="https://nocturne.invalid/index.html";
        static readonly byte[] page=Boot.Resource("Nocturne.html");
        internal static async Task Configure(CoreWebView2Environment env,CoreWebView2 core,string desktop,bool direct,Action end){
            var settings=core.Settings;
            settings.AreDefaultContextMenusEnabled=false;settings.AreDevToolsEnabled=false;
            settings.IsZoomControlEnabled=false;settings.IsStatusBarEnabled=false;
            settings.IsPinchZoomEnabled=false;settings.IsSwipeNavigationEnabled=false;
            settings.IsPasswordAutosaveEnabled=false;settings.IsGeneralAutofillEnabled=false;
            settings.AreBrowserAcceleratorKeysEnabled=false;settings.AreHostObjectsAllowed=false;
            core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
            core.NewWindowRequested+=(s,e)=>e.Handled=true;
            core.NavigationStarting+=(s,e)=>{if(e.Uri.Split('#')[0]!=Address)e.Cancel=true;};
            core.AddWebResourceRequestedFilter("https://*/*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,e)=>{
                if(e.Request.Uri.Split('#')[0]==Address)
                    e.Response=env.CreateWebResourceResponse(new MemoryStream(page,false),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
                else e.Response=env.CreateWebResourceResponse(null,404,"Not Found","Content-Length: 0");
            };
            if(Hosted)new ControlChannel(core,end);
            await core.AddScriptToExecuteOnDocumentCreatedAsync("window.nocturneDesktop="+desktop+";window.nocturneDirect="+(direct?"true":"false")+";window.nocturneControlled="+(Hosted?"true":"false")+";");
        }
        [STAThread] static int Main(string[] args) {
            try {
#if !QA
                Hosted=args.Contains("--stdio");Hidden=Hosted&&args.Contains("--hidden");
                if(Hosted&&(!Redirected(-10)||!Redirected(-11)))return 2;
#endif
                bool own;
                using(var mutex = new System.Threading.Mutex(true,Hosted?null:"Local\\"+Path.GetFileName(Data),out own)) {
                    if(!own) {
                        IntPtr h=FindWindow(null,Title);
                        if(h!=IntPtr.Zero) {PostMessage(h,Wake,IntPtr.Zero,IntPtr.Zero);SetForegroundWindow(h);}
                        return 0;
                    }
                    // Serialize only extraction. Hosted instances then run independently.
                    using(var install=new System.Threading.Mutex(false,"Local\\"+Path.GetFileName(Data)+".install")){
                        try{install.WaitOne();}catch(System.Threading.AbandonedMutexException){}
                        try{
                            Directory.CreateDirectory(Runtime);
                            foreach(var dll in new[]{"Microsoft.Web.WebView2.Core.dll","Microsoft.Web.WebView2.Wpf.dll","WebView2Loader.dll","WebView2-LICENSE.txt"})Materialize(dll);
                        }finally{install.ReleaseMutex();}
                    }
                    AppDomain.CurrentDomain.AssemblyResolve+=FindLibrary;
                    return Run();
                }
            }catch(Exception e){Report(e);return 1;}
        }
        [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
        static int Run(){
            CoreWebView2Environment.SetLoaderDllFolderPath(Runtime);
            if(Environment.GetEnvironmentVariable("NOCTURNE_WPF")!="1") {
                System.Windows.Forms.Application.EnableVisualStyles();
                using(var window=new DirectWindow()){
                    System.Windows.Forms.Application.Run(window);
                    if(!window.Failed)return 0;
#if QA
                    return 1;
#endif
                }
            }
            var app=new Application();
            return app.Run(new SkyWindow());
        }
        internal static void Report(Exception error) {
#if QA
            File.WriteAllText("qa-error.log",error.ToString());
#else
            if(Hosted){
                try{
                    var bytes=Encoding.UTF8.GetBytes("StarryNight startup error: "+error.Message+"\n");
                    Console.OpenStandardError().Write(bytes,0,bytes.Length);
                }catch(IOException){}
                return;
            }
            string msg = "星夜未能展卷。请察 Microsoft Edge WebView2 运行时是否可用，亦可径启同目录下之《星夜.html》。\n\n"+error.Message;
            MessageBox.Show(msg,Title,MessageBoxButton.OK,MessageBoxImage.Information);
#endif
        }
    }

    internal sealed partial class SkyWindow : Window {
        WebView2CompositionControl view;
        bool stopped,captured,updatingDisplay,inspecting,pinned;
        // Keep the normal surface in the work area, then extend the very same
        // alpha-composited window across all monitors on demand. WPF hit
        // tests transparent pixels through to the other applications. No part
        // of the desktop is sampled, and there is no system wallpaper change.
        [StructLayout(LayoutKind.Sequential)] struct Area{public int left,top,right,bottom;}
        [DllImport("user32.dll")] static extern int GetSystemMetrics(int index);
        [DllImport("user32.dll")] static extern bool SystemParametersInfo(uint action,uint n,ref Area area,uint options);
        [DllImport("user32.dll",SetLastError=true)] static extern bool SetWindowPos(IntPtr handle,IntPtr after,int x,int y,int width,int height,uint flags);
        string desktop="[]";
        public SkyWindow() {
            Title=Boot.Caption;
            if(Boot.Hidden){ShowInTaskbar=false;ShowActivated=false;IsHitTestVisible=false;Opacity=0;}
            WindowStyle=WindowStyle.None;AllowsTransparency=true;
            ResizeMode=ResizeMode.NoResize;Background=Brushes.Transparent;
            WindowStartupLocation=WindowStartupLocation.Manual;
            SnapsToDevicePixels=true;UseLayoutRounding=true;
#if QA
            ShowActivated=false;
            ShowInTaskbar=false;
#endif
            var area=SystemParameters.WorkArea;
            Left=area.Left;Top=area.Top;Width=area.Width;Height=area.Height;
            SourceInitialized+=(s,e)=>{
                var h = HwndSource.FromHwnd(new WindowInteropHelper(this).Handle);
                h.AddHook(WindowMessage);FitDesktop();
            };
            Loaded+=Initialize;
            Closed+=(s,e)=>{
                stopped=true;ReleaseGrip();
                if(view!=null)view.Dispose();
            };
            Deactivated+=(s,e)=>{
                ReleaseGrip();
                if(inspecting){
                    if(!pinned)Topmost=false;
                    Tell("inspect:leave");
                }
                Tell("dismiss");
            };
            PreviewMouseLeftButtonUp+=(s,e)=>Dispatcher.BeginInvoke(new Action(ReleaseGrip));
            PreviewKeyDown+=(s,e)=>{
                if(e.Key==Key.System && e.SystemKey==Key.F4){e.Handled=true;Close();}
            };
        }
        void ReleaseGrip(){
            if(captured && view!=null && Mouse.Captured==view)view.ReleaseMouseCapture();
            captured=false;
        }
        void FitDesktop(){
            if(stopped)return;
            int x=GetSystemMetrics(76),y=GetSystemMetrics(77),w=GetSystemMetrics(78),h=GetSystemMetrics(79);
            if(w<1||h<1)return;
            var work=new Area();
            if(!SystemParametersInfo(48,0,ref work,0)){
                work.left=0;work.top=0;work.right=GetSystemMetrics(0);work.bottom=GetSystemMetrics(1);
            }
            int spanWidth=w,spanHeight=h;
            if(!inspecting){
                x=work.left;y=work.top;w=work.right-x;h=work.bottom-y;
                if(w<=0||h<=0)return;
            }
            string next=String.Format(System.Globalization.CultureInfo.InvariantCulture,
                "[{0},{1},{2},{3},{4},{5},{6},{7}]",w,h,work.left-x,work.top-y,work.right-x,work.bottom-y,spanWidth,spanHeight);
            desktop=next;
            SetWindowPos(new WindowInteropHelper(this).Handle,IntPtr.Zero,x,y,w,h,0x0014);
            Tell("desktop:"+desktop);
        }
        IntPtr WindowMessage(IntPtr h,int m,IntPtr w,IntPtr l,ref bool handled){
            if(m==Boot.Wake) {
                WindowState=WindowState.Normal;
                Tell("show");Activate();if(view!=null)view.Focus();
                handled=true;
            }
            if(!updatingDisplay&&(m==0x007E||m==0x02E0||(m==0x001A&&w.ToInt32()==47))){
                updatingDisplay=true;
                Dispatcher.BeginInvoke(DispatcherPriority.Loaded,new Action(()=>{FitDesktop();updatingDisplay=false;}));
            }
            return IntPtr.Zero;
        }
        void Tell(string message) {
            if(!stopped && view!=null && view.CoreWebView2!=null)view.CoreWebView2.PostWebMessageAsString(message);
        }
        void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
            if(stopped || e.Source.Split('#')[0]!=Boot.Address)return;
            switch(e.TryGetWebMessageAsString()) {
                case "grab":
                    if(Mouse.LeftButton==MouseButtonState.Pressed && Mouse.Captured==null)captured=view.CaptureMouse();
                    break;
                case "release":ReleaseGrip();break;
                case "pin:1":pinned=true;Topmost=true;break;
                case "pin:0":pinned=false;Topmost=inspecting && IsActive;break;
                case "inspect:enter":
                    if(!inspecting){
                        inspecting=true;
                        if(IsActive)Topmost=true;
                        FitDesktop();
                    }
                    break;
                case "rest:inspect":
                    if(inspecting){inspecting=false;FitDesktop();Topmost=pinned;}
                    break;
                case "close":Dispatcher.BeginInvoke(new Action(Close));break;
                case "error":Boot.Report(new Exception("未能成画"));break;
                case "ready":
#if QA
                    RunChecks();
#else
                    if(!Boot.Hidden)view.Focus();
#endif
                    break;
            }
        }
        async void Initialize(object sender,RoutedEventArgs args) {
            try {
                view=new WebView2CompositionControl();
                view.DefaultBackgroundColor=System.Drawing.Color.Transparent;
                view.AllowExternalDrop=false;
                Content=view;
                var env = await CoreWebView2Environment.CreateAsync(null,Boot.Profile);
                if(stopped)return;
                await view.EnsureCoreWebView2Async(env);
                if(stopped)return;
                var core=view.CoreWebView2;
                await Boot.Configure(env,core,desktop,false,Close);
                if(stopped)return;
                core.WebMessageReceived+=Receive;
                core.Navigate(Boot.Address+"#desktop");
            }catch(Exception ex){
                if(!stopped){Boot.Report(ex);Close();}
            }
        }
    }
}
