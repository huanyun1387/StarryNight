/* Starry Night C ABI, Windows. Copyright (c) 2026 狐狸. LicenseRef-MITNC-1.0 */
#ifndef STARRY_NIGHT_H
#define STARRY_NIGHT_H
#include <stdint.h>
#if defined(SN_BUILD)
#define SN_API __declspec(dllexport)
#else
#define SN_API __declspec(dllimport)
#endif
#ifdef __cplusplus
extern "C" {
#endif
typedef struct sn_instance *sn_handle;
enum { SN_HIDDEN=1, SN_CLOSED=-1, SN_IO=-2, SN_BUFFER=-3, SN_INVALID=-4, SN_LIMIT=-5 };
#define SN_CAPACITY 131073u
/* UTF-8 strings, cdecl. Each handle owns exactly one child. No shared UI state.
   Only one reader and one writer per handle. Join both before sn_close. */
SN_API uint32_t __cdecl sn_version(void);
/* NULL path selects StarryNight.exe next to this DLL. Returns NULL on error. */
SN_API sn_handle __cdecl sn_open(const char *executable_utf8,uint32_t flags);
/* Send one JSON object without a newline. Returns 1 or a negative error. */
SN_API int __cdecl sn_send(sn_handle instance,const char *json_utf8);
/* >0 = bytes excluding trailing NUL, 0 = timeout. On SN_BUFFER the
   current line remains queued. Pass SN_CAPACITY to fit any supported line. */
SN_API int __cdecl sn_read(sn_handle instance,char *buffer,uint32_t capacity,uint32_t timeout_ms);
/* Closes the input and releases the instance. NULL is a no-op. */
SN_API void __cdecl sn_close(sn_handle instance);
#ifdef __cplusplus
}
#endif
#endif
