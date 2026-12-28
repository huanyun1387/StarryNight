using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Interop;
using System.Globalization;

namespace Nocturne {
    internal sealed partial class SkyWindow {
        [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(System.Drawing.Point p);
        readonly string dest=Environment.CurrentDirectory;
        void Log(string line){File.AppendAllText(Path.Combine(dest,"qa.log"),line+Environment.NewLine);}
        async Task<string> JS(string s){return await view.CoreWebView2.ExecuteScriptAsync(s);}
        async Task WaitMode(string name,int limit=8500){
            var t=System.Diagnostics.Stopwatch.StartNew();
            while(t.ElapsedMilliseconds<limit){
                if(await JS("document.getElementById('stage').dataset.state")==("\""+name+"\"")){
                    await Task.Delay(124);return;
                }
                await Task.Delay(70);
            }
            throw new Exception("Timeout waiting for "+name+" mode");
        }
        async Task KeyPress(string key){
            await JS("document.dispatchEvent(new KeyboardEvent('keydown',{key:'"+key+"',cancelable:true}))");
        }
        async Task<double> Value(string s){
            return double.Parse(await JS(s),CultureInfo.InvariantCulture);
        }
        async Task Require(string code,string message){
            if(await JS("!!("+code+")")!="true")throw new Exception(message);
        }
        int Alpha(RenderTargetBitmap bmp,double x,double y){
            var px=new byte[4];
            bmp.CopyPixels(new Int32Rect((int)(x*bmp.PixelWidth),(int)(y*bmp.PixelHeight),1,1),px,4,0);
            return px[3];
        }
        // Only the WPF window's composited layers, never the system desktop.
        void StoreView(string name,string mode=""){
            var dpi=VisualTreeHelper.GetDpi(this);
            int w=(int)Math.Round(ActualWidth*dpi.DpiScaleX),h=(int)Math.Round(ActualHeight*dpi.DpiScaleY);
            var bmp=new RenderTargetBitmap(w,h,dpi.PixelsPerInchX,dpi.PixelsPerInchY,PixelFormats.Pbgra32);
            bmp.Render(this);
            var enc=new PngBitmapEncoder();enc.Frames.Add(BitmapFrame.Create(bmp));
            using(var f=File.Create(Path.Combine(dest,name+".png")))enc.Save(f);
            var handle=new WindowInteropHelper(this).Handle;
            int covered=0;
            for(int i=0;i<40;i++)for(int j=0;j<25;j++)
                if(Alpha(bmp,(i+.5)/40.0,(j+.5)/25.0)>24)covered++;
            Log(name+"  size="+w+"x"+h+" dpr="+dpi.DpiScaleX+" coverage="+covered+"/1000");
            var area=new Area();
            SystemParametersInfo(48,0,ref area,0);
            bool enlarged=mode=="full"||mode=="partial";
            int expectedW=enlarged?GetSystemMetrics(78):area.right-area.left;
            int expectedH=enlarged?GetSystemMetrics(79):area.bottom-area.top;
            if(enlarged!=inspecting||Math.Abs(w-expectedW)>1||Math.Abs(h-expectedH)>1)
                throw new Exception("Unexpected window size during "+mode);
            foreach(var coord in new[]{new[]{.008,.008},new[]{.992,.008},new[]{.5,.5},new[]{.008,.992},new[]{.992,.992}}){
                double x=coord[0],y=coord[1];
                int alpha=Alpha(bmp,x,y);
                var p=PointToScreen(new Point(x*ActualWidth,y*ActualHeight));
                var hit=WindowFromPoint(new System.Drawing.Point((int)p.X,(int)p.Y))==handle;
                Log("   "+x+","+y+" alpha "+alpha+" windowHit "+hit);
                if(mode=="full"&&alpha<228)throw new Exception("Inspection left a visible border");
                if((mode=="open"||mode=="orb")&&x!=.5&&(alpha!=0||hit))throw new Exception("Desktop blocked");
                if(mode=="open"&&x==.5&&alpha<80)throw new Exception("Missing centre paint");
            }
            if(mode=="partial"&&(covered<8||covered>820))throw new Exception("Unexpected progress of brushwork");
            if(mode=="full"&&covered<998)throw new Exception("Gaps in finished sky");
            if(mode=="orb"&&(covered<1||covered>52))throw new Exception("Folded star bounds");
        }
        async Task Corners(){
            for(int side=0;side<4;side++){
                var ok=await JS(@"(()=>{
                  const side="+side+@",o=document.getElementById('orb'),m=document.getElementById('menu');
                  const r=o.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
                  const a=side&1?innerWidth-1:1,b=side&2?innerHeight-1:1;
                  for(const [type,X,Y]of [['pointerdown',x,y],['pointermove',a,b],['pointerup',a,b]])
                    o.dispatchEvent(new PointerEvent(type,{buttons:type==='pointerup'?0:1,isPrimary:true,pointerId:79,bubbles:true,clientX:X,clientY:Y}));
                  const t=o.getBoundingClientRect(),cx=t.x+t.width/2,cy=t.y+t.height/2;
                  o.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:cx,clientY:cy}));
                  const box=m.getBoundingClientRect(),[w,h,l,u,v,z]=window.nocturneDesktop;
                  const kx=innerWidth/w,ky=innerHeight/h;
                  return box.width>0&&box.height>0&&box.left>=l*kx-1&&box.right<=v*kx+1&&box.top>=u*ky-1&&box.bottom<=z*ky+1
                    &&Math.abs(cx-(side&1?v:l)*kx)<t.width&&Math.abs(cy-(side&2?z:u)*ky)<t.height;
                })()");
                if(ok!="true")throw new Exception("Star or menu at corner "+side+" is inaccessible");
                await KeyPress("Escape");
                Log("Orb menu inside work area, corner "+side);
            }
        }
        readonly System.Diagnostics.Stopwatch timeline=System.Diagnostics.Stopwatch.StartNew();
        readonly System.Collections.Generic.List<double> updates=new System.Collections.Generic.List<double>();
        readonly System.Collections.Generic.List<double> composites=new System.Collections.Generic.List<double>();
        System.Windows.Controls.Image ControlImage(DependencyObject root){
            var img=root as System.Windows.Controls.Image;
            if(img!=null)return img;
            int n=VisualTreeHelper.GetChildrenCount(root);
            for(int i=0;i<n;i++){
                var found=ControlImage(VisualTreeHelper.GetChild(root,i));if(found!=null)return found;
            }
            return null;
        }
        void ClipStats(string label,System.Collections.Generic.List<double> data){
            if(data.Count<3){Log(label+" samples "+data.Count);data.Clear();return;}
            var gaps=new System.Collections.Generic.List<double>();
            for(int i=1;i<data.Count;i++)gaps.Add(data[i]-data[i-1]);
            gaps.Sort();
            var fps=(data.Count-1)*1000/(data[data.Count-1]-data[0]);
            Log(label+" "+fps.ToString("F2")+" fps. Median "+gaps[gaps.Count/2].ToString("F2")+" ms, p95 "+gaps[(int)(gaps.Count*.95)].ToString("F2")+" ms, max "+gaps[gaps.Count-1].ToString("F2")+" ms");
            data.Clear();
        }
        void Stats(){
            ClipStats("WPF draw ticks",composites);ClipStats("WebView image updates",updates);
        }
        void Rendering(object sender,EventArgs e){composites.Add(timeline.Elapsed.TotalMilliseconds);}
        async void RunChecks(){
            try{
                Log(await JS("[innerWidth,innerHeight,devicePixelRatio,document.documentElement.className,stage.dataset.paintMs,sky.width,nocturneDesktop]"));
                await WaitMode("open");
                var img=ControlImage(view);
                Log("WebView surface "+(img==null?"no visual":img.Source.GetType().FullName));
                if(img!=null)img.Source.Changed+=(s,e)=>{updates.Add(timeline.Elapsed.TotalMilliseconds);};
                CompositionTarget.Rendering+=Rendering;
                await Require("document.documentElement.classList.contains('native')&&getComputedStyle(backdrop).display==='none'","Native background must be transparent");
                await JS(@"window.t0=performance.now(); window.framesQA=[];
                   window.probeQA=t=>{framesQA.push(t);if(t-t0<29500)requestAnimationFrame(probeQA)};requestAnimationFrame(probeQA);
                   window.fpsQA=()=>{let a=framesQA.slice();framesQA.length=0;return a.length<2?0:Math.round((a.length-1)*1000/(a[a.length-1]-a[0]))};
                   window.tideStart=lune.style.transform");
                await Task.Delay(1240);
                Log("Idle rAF "+await JS("fpsQA()"));
                await Require("lune.style.transform&&lune.style.transform!==tideStart","The moon must move");
                Stats();StoreView("native","open");
                await JS("document.querySelector('[data-id=fps]').click()");
                await Task.Delay(655);
                Log("Panel paint counter "+await JS("meters.textContent"));
                await JS("document.querySelector('[data-id=fps]').click()");
                for(int i=0;i<55&&await JS("stage.dataset.scenicReady==='true'")!="true";i++)await Task.Delay(100);
                await Require("stage.dataset.scenicReady==='true'","No landscape renderer");
                Log("Desktop rendering "+await JS("vista.dataset.backend"));
                composites.Clear();updates.Clear();
                await JS("document.getElementById('inspect').click();fpsQA()");
                await WaitMode("moving-inspect");
                await Task.Delay(995);
                Log("Painting rAF "+await JS("fpsQA()"));
                Stats();await KeyPress(" ");await Task.Delay(130);
                StoreView("native-stroke","partial");await KeyPress(" ");
                composites.Clear();updates.Clear();
                await Task.Delay(1980);
                Stats();await KeyPress(" ");
                await Require("stage.dataset.paused==='true'","Pause failed");
                await Task.Delay(205);
                Log("Landscape rAF "+await JS("fpsQA()"));
                StoreView("native-full","full");
                await KeyPress(" ");
                await WaitMode("open",8000);
                await Require("document.getElementById('screen').hidden&&traces.hidden","Unfinished desktop inspection");
                StoreView("native-restored","open");
                if(Topmost||inspecting)throw new Exception("Unexpected pin after inspection");
                await KeyPress("m");await WaitMode("folded");
                StoreView("native-orb","orb");
                await Corners();
                await KeyPress("m");await WaitMode("open");
                await KeyPress("i");await WaitMode("moving-inspect");await KeyPress("Escape");
                await WaitMode("open");
                await JS("document.querySelector('[data-group=colors]').click();document.querySelector('[data-preference=pinned]').click()");
                await Task.Delay(270);
                if(!Topmost)throw new Exception("Pin failed");
                double before=await Value("stage.getBoundingClientRect().width");
                await JS(@"document.querySelector('[data-preference=pinned]').click();
                   let z=document.querySelector('#range-size');z.value=88;z.dispatchEvent(new Event('input'));z.dispatchEvent(new Event('change'))");
                await Task.Delay(430);
                double after=await Value("stage.getBoundingClientRect().width");
                Log("Scale "+before+" to "+after+" pin "+Topmost);
                if(Math.Abs(after/before-.88)>.002||Topmost)throw new Exception("Resize or unpin failed");
                await JS("document.dispatchEvent(new KeyboardEvent('keydown',{key:'I',shiftKey:true}))");
                await WaitMode("moving-inspect");
                await Require("stage.dataset.live==='true'","Continuous view missing");
                Tell("inspect:leave");
                await WaitMode("open");
                if(Topmost||inspecting)throw new Exception("Focus handoff left an overlay");
                await Require("document.getElementById('screen').hidden&&traces.hidden","Focus handoff failed to remove pigment");
                Log("Continuous mode and simulated focus handoff passed");
                Log("OK");
            }catch(Exception ex){Log("FAILED "+ex);}
            {
                CompositionTarget.Rendering-=Rendering;
                try{await JS("localStorage.removeItem('nocturne.state.1')");}catch(Exception){}
                Close();
            }
        }
    }
}
