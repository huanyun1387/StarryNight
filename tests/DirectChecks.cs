using System;
using System.IO;
using System.Globalization;
using System.Threading.Tasks;
using System.Drawing;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
namespace Nocturne {
    internal sealed partial class DirectWindow {
        [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
        void Log(string line){File.AppendAllText("qa.log",line+Environment.NewLine);}
        async Task<string> JS(string s){return await core.ExecuteScriptAsync(s);}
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
        async Task SimulateKey(string key){
            await JS("document.dispatchEvent(new KeyboardEvent('keydown',{key:'"+key+"',cancelable:true}))");
        }
        async Task<double> Value(string s){
            return double.Parse(await JS(s),CultureInfo.InvariantCulture);
        }
        async Task Require(string code,string message){
            if(await JS("!!("+code+")")!="true")throw new Exception(message);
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
                await SimulateKey("Escape");
                Log("Orb menu inside work area, corner "+side);
            }
        }
        [DllImport("user32.dll")] static extern int GetWindowRgn(IntPtr h,IntPtr rgn);
        [DllImport("gdi32.dll")] static extern bool PtInRegion(IntPtr region,int x,int y);
        async Task StoreView(string name,string mode){
            using(var stream=new MemoryStream()){
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,stream);
                File.WriteAllBytes(name+".png",stream.ToArray());
                stream.Position=0;
                using(var bmp=new Bitmap(stream)){
                    int w=bmp.Width,h=bmp.Height,count=0;
                    for(int i=0;i<40;i++)for(int j=0;j<25;j++)
                        if(bmp.GetPixel((int)((i+.5)*w/40),(int)((j+.5)*h/25)).A>24)count++;
                    Log(name+" "+w+"x"+h+", coverage "+count+"/1000");
                    var area=new Area();SystemParametersInfo(48,0,ref area,0);
                    bool enlarged=mode=="full"||mode=="partial";
                    if(inspecting!=enlarged||Math.Abs(w-GetSystemMetrics(78))>1||
                       Math.Abs(h-GetSystemMetrics(79))>1)throw new Exception("Unexpected window size "+mode);
                    var rgn=CreateRectRgn(0,0,1,1);
                    int kind=GetWindowRgn(Handle,rgn);
                    Log("Actual desktop footprint "+bounds+" visual "+controller.Bounds);
                    if(!enlarged&&(bounds.Width>=span.Width||bounds.Height>=span.Height))throw new Exception("Native window not cropped");
                    try{
                        foreach(var q in new[]{new[]{.008,.008},new[]{.992,.008},new[]{.5,.5},new[]{.008,.992},new[]{.992,.992}}){
                            int x=(int)(w*q[0]),y=(int)(h*q[1]);
                            int alpha=bmp.GetPixel(x,y).A;
                            bool hit=WindowFromPoint(PointToScreen(new Point(x-bounds.X,y-bounds.Y)))==Handle;
                            bool shape=kind==0||PtInRegion(rgn,x-bounds.X,y-bounds.Y);
                            Log("   "+x+","+y+" alpha="+alpha+" hit="+hit+" inRegion="+shape);
                            if(mode=="full"&&(alpha<228||!shape))throw new Exception("Gap in inspection");
                            if(!enlarged&&q[0]!=.5&&(hit||shape||alpha!=0))throw new Exception("Desktop blocked");
                            if(!enlarged&&mode!="bloom"&&q[0]==.5&&(!shape||alpha<80))throw new Exception("No paint at centre");
                        }
                        if(mode!="full"){
                            if(mode=="bloom"&&bounds.Width<w*.56){
                                // Measure faint halo loss as well as the opaque brush tips.
                                int peak=0,n=0;
                                for(int y=Math.Max(0,bounds.Top-54);y<Math.Min(h,bounds.Bottom+54);y+=2)
                                    for(int x=Math.Max(0,bounds.Left-54);x<Math.Min(w,bounds.Right+54);x+=2){
                                        if(kind==0||PtInRegion(rgn,x-bounds.X,y-bounds.Y))continue;
                                        int a=bmp.GetPixel(x,y).A;
                                        if(a>2)n++;
                                        if(a>peak)peak=a;
                                    }
                                Log("Soft rim "+name+" outside "+n+" peak "+peak);
                                if(name.StartsWith("native-bloom-")&&int.Parse(name.Substring("native-bloom-".Length))<=560&&peak>3)
                                    throw new Exception("Early glow clipped to the opening region");
                            }
                            int samples=0,clear=0,cut=0,solid=0;
                            int stride=mode=="open"?6:12;
                            for(int j=5;j<h;j+=stride)for(int i=5;i<w;i+=stride){
                                bool yes=kind==0||PtInRegion(rgn,i-bounds.X,j-bounds.Y);
                                int a=bmp.GetPixel(i,j).A;
                                if(a>85)solid++;
                                if(yes&&a==0)clear++;
                                if(!yes&&a>85){if(cut<3)Log("Edge "+i+","+j+" alpha "+a);cut++;}
                                samples++;
                            }
                            Log("Hit profile "+mode+" clear "+clear+"/"+samples+" opaque cut "+cut+"/"+solid);
                            if(mode=="bloom"&&solid<20)throw new Exception("Opening star vanished");
                            if(mode=="bloom"&&cut>Math.Max(3,solid/500))throw new Exception("Clipped opening paint");
                        }
                        if(mode=="full"&&count<998)throw new Exception("Not fully opaque");
                        if(mode=="partial"&&(count<40||count>983))throw new Exception("Progress outside expected range");
                        if(mode=="orb"&&(count<1||count>48))throw new Exception("Orb silhouette");
                    }finally{DeleteObject(rgn);}
                }
            }
        }
        // A deterministic replay in an isolated QA window. All measurements
        // read our own WebView alpha and the Win32 hit region, not the desktop.
        async Task InspectBloom(){
            await SimulateKey("m");await WaitMode("folded");
            await JS(@"window.queueQA=[];window.clockQA=performance.now();
                window.requestAnimationFrame=fn=>queueQA.push(fn);
                window.tickQA=t=>{const a=queueQA;queueQA=[];a.forEach(fn=>fn(clockQA+t))};
                Object.defineProperty(performance,'now',{value:()=>clockQA})");
            await Task.Delay(125);
            await SimulateKey("m");await WaitMode("moving-open");
            foreach(int delay in new[]{0,17,40,70,110,150,205,250,300,355,410,465,510,560,650,750,880,1240,1630,1980,2190,2390,2550,2740,2970,3170}){
                await JS("tickQA("+delay+")");await Task.Delay(138);
                await StoreView("native-bloom-"+delay,"bloom");
            }
            await JS("tickQA(3270);tickQA(3290)");await WaitMode("open");
            await JS("clockQA+=3400");
            await SimulateKey("m");await WaitMode("moving-fold");
            foreach(int delay in new[]{0,95,190,280,370,460,550,640,730,820,910,1000,1090,1180,1270,1360,1450,1540,1630,1720,1770}){
                await JS("tickQA("+delay+")");await Task.Delay(120);
                await StoreView("native-gather-"+delay,"bloom");
            }
            await JS("tickQA(1810);tickQA(1850)");await WaitMode("folded");
            await JS(@"clockQA+=2000;
                (()=>{const o=document.getElementById('orb'),r=o.getBoundingClientRect();
                  const x=r.x+r.width/2,y=r.y+r.height/2,X=innerWidth*.156,Y=innerHeight*.81;
                  for(const [type,a,b]of [['pointerdown',x,y],['pointermove',X,Y],['pointerup',X,Y]])
                    o.dispatchEvent(new PointerEvent(type,{buttons:type==='pointerup'?0:1,isPrimary:true,pointerId:79,bubbles:true,clientX:a,clientY:b}));
                  tickQA(0)})()");
            await SimulateKey("m");await WaitMode("moving-open");
            foreach(int delay in new[]{0,72,140,200,270,342,410,470,515,570,668,760}){
                await JS("tickQA("+delay+")");await Task.Delay(120);
                await StoreView("native-flight-"+delay,"bloom");
                if(bounds.Width>=span.Width*.65||bounds.Height>=span.Height*.71)
                    throw new Exception("Oversized footprint in flight");
            }
            await JS("tickQA(4140);tickQA(4150)");await WaitMode("open");
        }
        async Task SendClick(string selector){
            var xy=await JS(@"(()=>{const r=document.querySelector('"+selector+@"').getBoundingClientRect();
                return [Math.round((r.x+r.width*.5)*devicePixelRatio),Math.round((r.y+r.height*.5)*devicePixelRatio)]})()");
            var pair=xy.Trim('[',']').Split(',');
            var pt=new Point(int.Parse(pair[0])-bounds.X,int.Parse(pair[1])-bounds.Y);
            var r=CreateRectRgn(0,0,1,1);
            try{
                if(GetWindowRgn(Handle,r)!=0&&!PtInRegion(r,pt.X,pt.Y))throw new Exception("Control outside hit region: "+selector);
            }finally{DeleteObject(r);}
            foreach(int code in new[]{512,513,514}){
                var msg=System.Windows.Forms.Message.Create(Handle,code,(IntPtr)(code==513?1:0),(IntPtr)((pt.Y<<16)|pt.X));
                WndProc(ref msg);
            }
            await Task.Delay(125);
        }
        void ScaleWheel(int ticks){
            var pt=PointToScreen(new Point(bounds.Width/2,bounds.Height/2));
            int x=pt.X&65535,y=pt.Y&65535;
            var msg=System.Windows.Forms.Message.Create(Handle,0x20a,(IntPtr)((ticks*120<<16)|8),(IntPtr)((y<<16)|x));
            WndProc(ref msg);
        }
        // Optional compositor events from the private test profile only.
        CoreWebView2DevToolsProtocolEventReceiver trace;
        async Task BeginProbe(){
            if(Environment.GetEnvironmentVariable("NOCTURNE_TEST_FRAMES")!="1")return;
            try{
                File.WriteAllText("timings.jsonl","");
                trace=core.GetDevToolsProtocolEventReceiver("Tracing.dataCollected");
                trace.DevToolsProtocolEventReceived+=(s,e)=>File.AppendAllText("timings.jsonl",e.ParameterObjectAsJson+Environment.NewLine);
                await core.CallDevToolsProtocolMethodAsync("Tracing.start","{\"categories\":\"-*,disabled-by-default-display.framedisplayed\",\"transferMode\":\"ReportEvents\"}");
                Log("Started frame measurements");
            }catch(Exception e){Log("No compositor timings "+e.Message);trace=null;}
        }
        async Task EndProbe(){
            if(trace==null)return;
            try{await core.CallDevToolsProtocolMethodAsync("Tracing.end","{}");}
            catch(Exception e){Log("No frame measurements "+e.Message);}
        }
        async void RunChecks(){
            try{
                Log("DirectComposition "+await JS("[innerWidth,innerHeight,devicePixelRatio,document.documentElement.className,stage.dataset.paintMs,sky.width,nocturneDesktop]"));
                await WaitMode("open");
                if(Environment.GetEnvironmentVariable("NOCTURNE_TEST_BLOOM")=="1"){
                    await InspectBloom();Log("OK");Close();return;
                }
                await Require("document.documentElement.classList.contains('native')&&getComputedStyle(backdrop).display==='none'","Native background must be transparent");
                await JS(@"window.t0=performance.now(); window.framesQA=[];
                   window.probeQA=t=>{framesQA.push(t);if(t-t0<29500)requestAnimationFrame(probeQA)};requestAnimationFrame(probeQA);
                   window.fpsQA=()=>{let a=framesQA.slice();framesQA.length=0;return a.length<2?0:Math.round((a.length-1)*1000/(a[a.length-1]-a[0]))};
                   window.tideStart=lune.style.transform");
                await Task.Delay(1240);
                Log("Idle rAF "+await JS("fpsQA()"));
                await Require("lune.style.transform&&lune.style.transform!==tideStart","The moon must move");
                await StoreView("native","open");
                for(int i=0;i<55&&await JS("stage.dataset.scenicReady==='true'")!="true";i++)await Task.Delay(100);
                await Require("stage.dataset.scenicReady==='true'","No landscape renderer");
                Log("Desktop rendering "+await JS("vista.dataset.backend"));

                await BeginProbe();
                if(trace!=null){
                    // Measure a complete round trip separately so PNG encoding
                    // and manual pause do not count against the frame timings.
                    await Task.Delay(610);
                    await JS("fpsQA()");
                    await SendClick("#inspect");await WaitMode("moving-inspect");
                    await WaitMode("open",15200);
                    Log("Round trip rAF "+await JS("fpsQA()"));
                    await Task.Delay(260);await EndProbe();await Task.Delay(285);
                    if(inspecting||TopMost)throw new Exception("Inspection did not release the desktop");
                    Log("OK");Close();return;
                }
                await JS("fpsQA()");await SendClick("#inspect");
                await WaitMode("moving-inspect");
                await Task.Delay(995);
                Log("Painting rAF "+await JS("fpsQA()"));
                await SimulateKey(" ");await Task.Delay(130);
                await StoreView("native-stroke","partial");
                await SimulateKey(" ");

                await Task.Delay(1980);
                await SimulateKey(" ");
                await Require("stage.dataset.paused==='true'","Pause failed");
                await Task.Delay(205);
                Log("Landscape rAF "+await JS("fpsQA()"));
                await StoreView("native-full","full");
                await SimulateKey(" ");
                await Task.Delay(1420);await SimulateKey(" ");await Task.Delay(130);
                await StoreView("native-push","full");
                await SimulateKey(" ");
                await WaitMode("open",8000);
                await Require("document.getElementById('screen').hidden&&traces.hidden","Unfinished desktop inspection");
                await StoreView("native-restored","open");
                if(TopMost||inspecting)throw new Exception("Unexpected pin after inspection");
                await SimulateKey("m");await WaitMode("folded");
                await StoreView("native-orb","orb");
                await Corners();
                await SimulateKey("m");await WaitMode("open");
                await SimulateKey("i");await WaitMode("moving-inspect");await SimulateKey("Escape");
                await WaitMode("open");
                await SendClick("[data-group=colors]");await Task.Delay(250);await SendClick("[data-preference=pinned]");
                await Task.Delay(270);
                if(!TopMost)throw new Exception("Pin failed");
                double before=await Value("stage.getBoundingClientRect().width");
                await JS(@"document.querySelector('[data-preference=pinned]').click();
                   let z=document.querySelector('#range-size');z.value=88;z.dispatchEvent(new Event('input'));z.dispatchEvent(new Event('change'))");
                await Task.Delay(430);
                double after=await Value("stage.getBoundingClientRect().width");
                Log("Scale "+before+" to "+after+" pin "+TopMost);
                if(Math.Abs(after/before-.88)>.002||TopMost)throw new Exception("Resize or unpin failed");
                await JS(@"window.scaleSamples=[];
                   const measureSize=t=>{scaleSamples.push([t,stage.getBoundingClientRect().width]);
                     if(t-scaleSamples[0][0]<1450)requestAnimationFrame(measureSize)};
                   requestAnimationFrame(measureSize)");
                await Task.Delay(90);
                ScaleWheel(1);await Task.Delay(60);ScaleWheel(1);await Task.Delay(64);
                ScaleWheel(-1);await Task.Delay(490);
                double wheel=await Value("stage.getBoundingClientRect().width");
                Log("Ctrl-wheel 88 -> 93: "+(wheel/before*100)+" percent, samples "+await JS("scaleSamples.length"));
                if(Math.Abs(wheel/before-.93)>.003)throw new Exception("Desktop Ctrl + wheel dropped");
                await SendClick("#range-size");await Task.Delay(480);
                double ruler=await Value("stage.getBoundingClientRect().width");
                Log("Ruler click to "+ruler/before*100+" percent, frame change "+await JS("Math.max(...scaleSamples.slice(1).map((v,i)=>Math.abs(v[1]-scaleSamples[i][1])))"));
                if(Math.Abs(ruler/before-.99)>.005)throw new Exception("Tap on ruler dropped");
                await JS("document.dispatchEvent(new KeyboardEvent('keydown',{key:'I',shiftKey:true}))");
                await WaitMode("moving-inspect");
                await Require("stage.dataset.live==='true'","Continuous view missing");
                Tell("inspect:leave");
                await WaitMode("open");
                if(TopMost||inspecting)throw new Exception("Focus handoff left an overlay");
                await Require("document.getElementById('screen').hidden&&traces.hidden","Focus handoff failed to remove pigment");
                Log("Continuous mode and simulated focus handoff passed");
                Log("OK");
            }catch(Exception ex){Log("FAILED "+ex);}
            {

                try{await JS("localStorage.removeItem('nocturne.state.1')");}catch(Exception){}
                Close();
            }
        }
    }
}
