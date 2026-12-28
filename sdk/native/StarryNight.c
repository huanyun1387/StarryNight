/* Copyright (c) 2026 狐狸. LicenseRef-MITNC-1.0 */
#define WIN32_LEAN_AND_MEAN
#ifndef _WIN32_WINNT
#define _WIN32_WINNT 0x0601
#endif
#define SN_BUILD
#include <windows.h>
#include <wchar.h>
#include <string.h>
#include "../StarryNight.h"

struct sn_instance {
    HANDLE process, input, output;
    uint32_t used;
    char pending[SN_CAPACITY];
};
static HINSTANCE module;
BOOL WINAPI DllMain(HINSTANCE instance,DWORD reason,LPVOID reserved) {
    (void)reserved;
    if(reason==DLL_PROCESS_ATTACH)module=instance;
    return TRUE;
}
uint32_t __cdecl sn_version(void) { return 1; }
static void release(HANDLE h){ if(h&&h!=INVALID_HANDLE_VALUE)CloseHandle(h); }
static int find_exe(const char *source,wchar_t *path,DWORD capacity){
    if(source){
        int n=MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,source,-1,path,(int)capacity);
        return n>1;
    }
    DWORD n=GetModuleFileNameW(module,path,capacity);
    if(!n||n>=capacity)return 0;
    wchar_t *base=wcsrchr(path,L'\\');
    if(!base)return 0;
    const wchar_t file[]=L"StarryNight.exe";
    if((base-path)+1+sizeof(file)/sizeof(*file)>capacity)return 0;
    memcpy(base+1,file,sizeof(file));
    return 1;
}
sn_handle __cdecl sn_open(const char *executable,uint32_t flags){
    if(flags&~(uint32_t)SN_HIDDEN){SetLastError(ERROR_INVALID_PARAMETER);return NULL;}
    HANDLE heap=GetProcessHeap();
    sn_handle h=(sn_handle)HeapAlloc(heap,HEAP_ZERO_MEMORY,sizeof(*h));
    if(!h)return NULL;
    wchar_t *path=(wchar_t*)HeapAlloc(heap,HEAP_ZERO_MEMORY,32768*sizeof(wchar_t));
    SECURITY_ATTRIBUTES sa={sizeof(sa),NULL,TRUE};
    HANDLE inherited[3]={NULL,NULL,NULL};
    STARTUPINFOEXW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si,sizeof(si));ZeroMemory(&pi,sizeof(pi));
    SIZE_T bytes=0;
    DWORD error=0;
    int initialized=0,started=0;
    wchar_t command[]=L"StarryNight.exe --stdio --hidden";
    if(!(flags&SN_HIDDEN))command[wcslen(L"StarryNight.exe --stdio")]=0;
    if(!path||!find_exe(executable,path,32768)){SetLastError(ERROR_INVALID_NAME);goto done;}
    if(!CreatePipe(&inherited[0],&h->input,&sa,65536)||
       !SetHandleInformation(h->input,HANDLE_FLAG_INHERIT,0)||
       !CreatePipe(&h->output,&inherited[1],&sa,SN_CAPACITY)||
       !SetHandleInformation(h->output,HANDLE_FLAG_INHERIT,0))goto done;
    inherited[2]=CreateFileW(L"NUL",GENERIC_WRITE,FILE_SHARE_READ|FILE_SHARE_WRITE,&sa,OPEN_EXISTING,FILE_ATTRIBUTE_NORMAL,NULL);
    if(inherited[2]==INVALID_HANDLE_VALUE)goto done;
    // Explicitly limit inheritance, including in a host that has unrelated pipes.
    InitializeProcThreadAttributeList(NULL,1,0,&bytes);
    si.lpAttributeList=(LPPROC_THREAD_ATTRIBUTE_LIST)HeapAlloc(heap,0,bytes);
    if(!si.lpAttributeList||!InitializeProcThreadAttributeList(si.lpAttributeList,1,0,&bytes))goto done;
    initialized=1;
    if(!UpdateProcThreadAttribute(si.lpAttributeList,0,PROC_THREAD_ATTRIBUTE_HANDLE_LIST,
                                  inherited,sizeof(inherited),NULL,NULL))goto done;
    si.StartupInfo.cb=sizeof(si);
    si.StartupInfo.dwFlags=STARTF_USESTDHANDLES;
    si.StartupInfo.hStdInput=inherited[0];
    si.StartupInfo.hStdOutput=inherited[1];
    si.StartupInfo.hStdError=inherited[2];
    if(!CreateProcessW(path,command,NULL,NULL,TRUE,EXTENDED_STARTUPINFO_PRESENT|CREATE_NO_WINDOW,
                       NULL,NULL,&si.StartupInfo,&pi))goto done;
    h->process=pi.hProcess;
    release(pi.hThread);
    started=1;
done:
    error=GetLastError();
    if(initialized)DeleteProcThreadAttributeList(si.lpAttributeList);
    if(si.lpAttributeList)HeapFree(heap,0,si.lpAttributeList);
    if(path)HeapFree(heap,0,path);
    for(unsigned i=0;i<3;i++)release(inherited[i]);
    if(!started){
        release(h->input);release(h->output);HeapFree(heap,0,h);
        SetLastError(error);return NULL;
    }
    return h;
}
int __cdecl sn_send(sn_handle h,const char *json){
    if(!h||!json||!*json)return SN_INVALID;
    size_t n=strlen(json);
    if(n>65536)return SN_LIMIT;
    if(strpbrk(json,"\r\n"))return SN_INVALID;
    DWORD written=0;
    if(!WriteFile(h->input,json,(DWORD)n,&written,NULL)||written!=n||
       !WriteFile(h->input,"\n",1,&written,NULL)||written!=1){
        return GetLastError()==ERROR_BROKEN_PIPE?SN_CLOSED:SN_IO;
    }
    return 1;
}
int __cdecl sn_read(sn_handle h,char *buffer,uint32_t capacity,uint32_t timeout){
    if(!h||!buffer||!capacity)return SN_INVALID;
    const ULONGLONG start=GetTickCount64();
    for(;;){
        const char *end=(const char*)memchr(h->pending,'\n',h->used);
        if(end){
            uint32_t n=(uint32_t)(end-h->pending);
            if(n>=capacity)return SN_BUFFER;
            memcpy(buffer,h->pending,n);buffer[n]=0;
            h->used-=n+1;
            memmove(h->pending,end+1,h->used);
            return (int)n;
        }
        if(h->used>=SN_CAPACITY)return SN_LIMIT;
        DWORD available=0,taken=0;
        if(!PeekNamedPipe(h->output,NULL,0,NULL,&available,NULL)){
            return GetLastError()==ERROR_BROKEN_PIPE?SN_CLOSED:SN_IO;
        }
        if(available){
            if(available>SN_CAPACITY-h->used)available=SN_CAPACITY-h->used;
            if(!ReadFile(h->output,h->pending+h->used,available,&taken,NULL))return SN_IO;
            if(!taken)return SN_CLOSED;
            h->used+=taken;
            continue;
        }
        if(WaitForSingleObject(h->process,0)==WAIT_OBJECT_0)return SN_CLOSED;
        ULONGLONG elapsed=GetTickCount64()-start;
        if(elapsed>=timeout)return 0;
        Sleep((DWORD)(timeout-elapsed>4?4:timeout-elapsed));
    }
}
void __cdecl sn_close(sn_handle h){
    if(!h)return;
    release(h->input);release(h->output);
    if(WaitForSingleObject(h->process,10000)==WAIT_TIMEOUT){
        // The handle always belongs to the one child created by this instance.
        TerminateProcess(h->process,1);WaitForSingleObject(h->process,1500);
    }
    release(h->process);HeapFree(GetProcessHeap(),0,h);
}
