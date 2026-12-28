// Compile for x64. Place the executable next to StarryNight.dll.
using System;
using System.Text;
using System.Runtime.InteropServices;

static class DotNetDemo {
    const string Dll="StarryNight.dll";
    [DllImport(Dll, CallingConvention=CallingConvention.Cdecl, SetLastError=true)]
    static extern IntPtr sn_open(IntPtr file,uint flags);
    [DllImport(Dll, CallingConvention=CallingConvention.Cdecl)]
    static extern int sn_send(IntPtr h,byte[] json);
    [DllImport(Dll, CallingConvention=CallingConvention.Cdecl)]
    static extern int sn_read(IntPtr h,[Out] byte[] buffer,uint size,uint timeout);
    [DllImport(Dll, CallingConvention=CallingConvention.Cdecl)]
    static extern void sn_close(IntPtr h);

    static string Call(IntPtr handle,string json) {
        if(sn_send(handle,Encoding.UTF8.GetBytes(json+"\0"))!=1)throw new Exception("Send failed");
        byte[] data=new byte[131073];
        int n=sn_read(handle,data,(uint)data.Length,25000);
        if(n<=0)throw new Exception("Read failed: "+n);
        return Encoding.UTF8.GetString(data,0,n);
    }
    public static int Main(string[] args){
        bool test=Array.IndexOf(args,"--test")>=0;
        IntPtr h=sn_open(IntPtr.Zero,test?1u:0u);
        if(h==IntPtr.Zero)throw new System.ComponentModel.Win32Exception();
        try {
            string reply=Call(h,@"{""id"":1,""op"":""set"",""params"":{""theme"":""rose"",""size"":97}}");
            Console.WriteLine(reply);
            if(!reply.Contains(@"""theme"":""rose"""))return 1;
            if(!test){Console.WriteLine("Press Enter to close.");Console.ReadLine();}
            return 0;
        }finally{sn_close(h);}
    }
}
