// Copyright (c) 2026 狐狸. LicenseRef-MITNC-1.0
using System;
using System.IO;
using System.Text;
using System.Threading;
using System.Collections.Concurrent;
using Microsoft.Web.WebView2.Core;

namespace Nocturne {
    // Explicit --stdio only. The inherited handles are the entire transport.
    // No sockets, shell invocation, script evaluation or global message hook.
    internal sealed class ControlChannel {
        const int Limit=65536;
        readonly BlockingCollection<string> output=new BlockingCollection<string>(128);
        readonly SemaphoreSlim available=new SemaphoreSlim(16,16);
        readonly SynchronizationContext ui;
        readonly CoreWebView2 view;
        readonly Action close;
        int started,stopping;
        internal ControlChannel(CoreWebView2 core,Action end){
            ui=SynchronizationContext.Current;
            if(ui==null)throw new InvalidOperationException("No UI dispatcher");
            view=core;close=end;
            core.WebMessageReceived+=Receive;
            core.ProcessFailed+=(s,e)=>{
                if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited||
                   e.ProcessFailedKind==CoreWebView2ProcessFailedKind.BrowserProcessExited)Stop();
            };
        }
        void Stop(){
            if(Interlocked.Exchange(ref stopping,1)!=0)return;
            try{ui.Post(_=>close(),null);}catch(InvalidOperationException){}
        }
        void Receive(object sender,CoreWebView2WebMessageReceivedEventArgs e){
            if(stopping!=0||e.Source.Split('#')[0]!=Boot.Address)return;
            string msg=e.TryGetWebMessageAsString();
            if(msg=="error"){Stop();return;}
            if(msg=="sn:ready"){
                if(Interlocked.Exchange(ref started,1)==0){
                    new Thread(Write){IsBackground=true,Name="Starry reply"}.Start();
                    new Thread(Read){IsBackground=true,Name="Starry request"}.Start();
                }
                return;
            }
            if(!msg.StartsWith("sn:",StringComparison.Ordinal)||output.IsAddingCompleted)return;
            if(msg.StartsWith("sn:reply:",StringComparison.Ordinal)){
                available.Release();Send(msg.Substring(9));
            }else if(msg.StartsWith("sn:event:",StringComparison.Ordinal))Send(msg.Substring(9));
            else if(msg.StartsWith("sn:close:",StringComparison.Ordinal)){
                if(msg.Length>9)Send(msg.Substring(9));
                output.CompleteAdding();
            }
        }
        void Send(string text){
            // A host that stops reading cannot block the compositor or grow an
            // unbounded queue. Normal request/reply is limited to 16 in flight.
            if(!output.TryAdd(text))Stop();
        }
        void Post(string data){
            if(stopping!=0||output.IsAddingCompleted)return;
            if(data!=null)available.Wait();
            ui.Post(_=>{
                if(stopping!=0||output.IsAddingCompleted)return;
                try{view.PostWebMessageAsString(data==null?"sn:eof":"sn:request:"+data);}
                catch(Exception){Stop();}
            },null);
        }
        void Read(){
            try{
                var stream=Console.OpenStandardInput();
                var encoding=new UTF8Encoding(false,true);
                var buffer=new byte[4096];var line=new byte[Limit+1];
                int n=0,read;
                while(stopping==0&&(read=stream.Read(buffer,0,buffer.Length))>0){
                    for(int i=0;i<read;i++){
                        byte b=buffer[i];
                        if(b!=10){if(n<line.Length)line[n++]=b;continue;}
                        if(n>0&&n<=Limit&&line[n-1]==13)n--;
                        if(n>0){
                            try{Post(n>Limit?"":encoding.GetString(line,0,n));}
                            catch(DecoderFallbackException){Post("");}
                        }
                        n=0;
                    }
                }
                if(n>0){
                    try{Post(n>Limit?"":encoding.GetString(line,0,n));}
                    catch(DecoderFallbackException){Post("");}
                }
                Post(null);
            }catch(IOException){Stop();}
             catch(Exception){Stop();}
        }
        void Write(){
            try{
                var stream=Console.OpenStandardOutput();
                var enc=new UTF8Encoding(false);
                foreach(var line in output.GetConsumingEnumerable()){
                    var bytes=enc.GetBytes(line+"\n");
                    stream.Write(bytes,0,bytes.Length);
                    stream.Flush();
                }
            }catch(IOException){}
             catch(ObjectDisposedException){}
            finally{Stop();}
        }
    }
}
