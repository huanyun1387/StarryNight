/* Works with C or C++. Link with StarryNight.lib. */
#include <stdio.h>
#include <string.h>
#include "../StarryNight.h"

int main(int argc, char **argv) {
    int test=argc>1 && strcmp(argv[1],"--test")==0;
    sn_handle ui=sn_open(NULL,test?SN_HIDDEN:0);
    if(!ui){fputs("Could not start StarryNight.exe\n",stderr);return 1;}
    int status=1;
    static char line[SN_CAPACITY];
    const char request[]="{\"id\":1,\"op\":\"set\",\"params\":{\"theme\":\"iris\",\"size\":94}}";
    if(sn_version()!=1||sn_send(ui,request)!=1)goto done;
    if(sn_read(ui,line,sizeof(line),25000)<=0)goto done;
    puts(line);
    if(!strstr(line,"\"ok\":true")||!strstr(line,"\"theme\":\"iris\""))goto done;
    if(!test){puts("Press Enter to close.");(void)getchar();}
    status=0;
done:
    sn_close(ui);
    return status;
}
