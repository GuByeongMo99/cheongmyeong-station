// Cheongmyeong. x64 Win32 host for one immutable document. No HTTP server,
// unpacked game data, script input from the command line, or system-wide hooks.
#define NOMINMAX
#define WIN32_LEAN_AND_MEAN
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <shellapi.h>
#include <psapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <wrl.h>
#include <string>
#include <algorithm>
#include <vector>
#include <cwctype>
#include "WebView2.h"
#include "WebView2EnvironmentOptions.h"
using Microsoft::WRL::ComPtr;
using Microsoft::WRL::Callback;
using std::wstring;
static constexpr wchar_t title[]=L"청명역  ·  두 번의 불빛";
static constexpr wchar_t home[]=L"https://cheongmyeong.invalid/";
static constexpr UINT toggle=WM_APP+1, fatal=WM_APP+2, quit=WM_APP+3;
static UINT_PTR watchdog=3;
static HWND win=nullptr;
static bool full=false,ending=false,ready=false;
static WINDOWPLACEMENT saved{sizeof(WINDOWPLACEMENT)};
static ComPtr<ICoreWebView2Environment> env;
static ComPtr<ICoreWebView2Controller> controller;
static ComPtr<ICoreWebView2> page;
static int exitCode=0;
static wstring errorText;
struct Run {
 bool test=false,display=false,initialTunnel=false,initialSurvivor=false,initialFull=false,scaleOne=true,eco=false;
 int width=1920,loops=1,duration=64;
 wstring quality=L"auto",task=L"walk";
} opt;
static std::string utf8(const wstring& s){
 int n=WideCharToMultiByte(CP_UTF8,0,s.data(),(int)s.size(),nullptr,0,nullptr,nullptr);
 std::string t(n,0);if(n)WideCharToMultiByte(CP_UTF8,0,s.data(),(int)s.size(),t.data(),n,nullptr,nullptr);
 return t;
}
static wstring wide(const char* s,int len){
 int n=MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,s,len,nullptr,0);
 wstring t(n,0);if(n)MultiByteToWideChar(CP_UTF8,MB_ERR_INVALID_CHARS,s,len,t.data(),n);
 return t;
}
static void emit(const wstring& row){
 if(!opt.test)return;
 HANDLE out=GetStdHandle(STD_OUTPUT_HANDLE);
 if(!out||out==INVALID_HANDLE_VALUE)return;
 auto b=utf8(row+L"\n");
 size_t offset=0;
 while(offset<b.size()){
  DWORD wrote=0;if(!WriteFile(out,b.data()+offset,(DWORD)std::min<size_t>(b.size()-offset,32768),&wrote,nullptr)||!wrote)break;
  offset+=wrote;
 }
}
static void fail(const wchar_t* why,HRESULT result=E_FAIL){
 if(ending||!errorText.empty())return;
 wchar_t code[30];swprintf_s(code,L"0x%08lX",(unsigned long)result);
 errorText=wstring(why)+L"\n\n"+code;
 emit(wstring(L"{\"type\":\"hostError\",\"code\":\"")+code+L"\",\"message\":\""+why+L"\"}");
 exitCode=1;PostMessageW(win,fatal,0,0);
}
static void options(){
 int n=0;auto v=CommandLineToArgvW(GetCommandLineW(),&n);
 for(int i=1;i<n;i++){
  const wstring a=v[i];auto kv=a.find(L'=');const auto k=a.substr(0,kv),value=a.substr(kv+1);
  if(a==L"--tunnel")opt.initialTunnel=true;
  if(a==L"--survivor")opt.initialSurvivor=true;
  if(a==L"--fullscreen")opt.initialFull=true;
  if(a==L"--profile")opt.test=true;
  if(a==L"--show")opt.display=true;
  if(a==L"--system-dpi")opt.scaleOne=false;
  if(a==L"--integrated")opt.eco=true;
  if(k==L"--width")opt.width=std::clamp(_wtoi(value.c_str()),800,3840);
  if(k==L"--runs")opt.loops=std::clamp(_wtoi(value.c_str()),1,32);
  if(k==L"--duration")opt.duration=std::clamp(_wtoi(value.c_str()),2,64);
  if(k==L"--quality"&&(value==L"native"||value==L"eco"||value==L"auto"))opt.quality=value;
  if(k==L"--task"&&(value==L"walk"||value==L"follow"||value==L"probe"||value==L"live"||value==L"river"||value==L"story"||value==L"resume"||value==L"smoke"||value==L"switch"))opt.task=value;
 }
 LocalFree(v);
}
struct Data{const char* ptr;DWORD size;};
static Data resource(int id){
 auto r=FindResourceW(nullptr,MAKEINTRESOURCEW(id),RT_RCDATA);
 return r?Data{static_cast<const char*>(LockResource(LoadResource(nullptr,r))),SizeofResource(nullptr,r)}:Data{};
}
static bool allowed(const wchar_t* uri){
 if(!uri)return false;
 return wcscmp(uri,home)==0||wcscmp(uri,L"https://cheongmyeong.invalid/#tunnel")==0||
        wcscmp(uri,L"https://cheongmyeong.invalid/#survivor")==0||wcscmp(uri,L"https://cheongmyeong.invalid/#review")==0;
}
static HRESULT response(ICoreWebView2*,ICoreWebView2WebResourceRequestedEventArgs* a){
 ComPtr<ICoreWebView2WebResourceRequest> req;
 if(FAILED(a->get_Request(&req)))return E_FAIL;
 LPWSTR uri=nullptr;req->get_Uri(&uri);
 COREWEBVIEW2_WEB_RESOURCE_CONTEXT kind{};a->get_ResourceContext(&kind);
 const bool isPage=allowed(uri)&&kind==COREWEBVIEW2_WEB_RESOURCE_CONTEXT_DOCUMENT;
 bool icon=uri&&wcscmp(uri,L"https://cheongmyeong.invalid/favicon.ico")==0;
 CoTaskMemFree(uri);
 ComPtr<IStream> stream;
 if(isPage){
   auto doc=resource(101);
   if(!doc.ptr||doc.size<100000){fail(L"내장된 청명역 자료를 찾을 수 없습니다.");return E_FAIL;}
   stream.Attach(SHCreateMemStream((const BYTE*)doc.ptr,doc.size));
   if(!stream){fail(L"장면을 불러올 메모리가 부족합니다.",E_OUTOFMEMORY);return E_OUTOFMEMORY;}
 }
 const wchar_t* headers=L"Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n"
 L"Content-Security-Policy: default-src 'none'; img-src data: blob:; script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; connect-src 'none'\r\n";
 ComPtr<ICoreWebView2WebResourceResponse> res;
 HRESULT h=env->CreateWebResourceResponse(stream.Get(),isPage?200:icon?204:403,isPage?L"OK":icon?L"No Content":L"Forbidden",headers,&res);
 if(FAILED(h)){fail(L"내장된 화면을 구성할 수 없습니다.",h);return h;}
 if(!isPage&&!icon)emit(L"{\"type\":\"blocked\"}");
 return a->put_Response(res.Get());
}
static void resize(){
 if(!controller)return;
 RECT rect{};GetClientRect(win,&rect);
 if(rect.right>0&&rect.bottom>0)controller->put_Bounds(rect);
}
static void fullscreen(){
 if(!full){
  GetWindowPlacement(win,&saved);
  MONITORINFO monitor{sizeof(MONITORINFO)};
  GetMonitorInfoW(MonitorFromWindow(win,MONITOR_DEFAULTTONEAREST),&monitor);
  const auto& r=monitor.rcMonitor;
  full=true;
  SetWindowLongPtrW(win,GWL_STYLE,GetWindowLongPtrW(win,GWL_STYLE)&~WS_OVERLAPPEDWINDOW);
  SetWindowPos(win,nullptr,r.left,r.top,r.right-r.left,r.bottom-r.top,SWP_NOZORDER|SWP_NOACTIVATE|SWP_FRAMECHANGED);
 }else{
  full=false;
  SetWindowLongPtrW(win,GWL_STYLE,GetWindowLongPtrW(win,GWL_STYLE)|WS_OVERLAPPEDWINDOW);
  SetWindowPlacement(win,&saved);
  SetWindowPos(win,nullptr,0,0,0,0,SWP_NOMOVE|SWP_NOSIZE|SWP_NOZORDER|SWP_NOACTIVATE|SWP_FRAMECHANGED);
 }
 resize();
}
static void processes(bool memory=false){
 if(!opt.test)return;
 ComPtr<ICoreWebView2Environment8> eight;
 ComPtr<ICoreWebView2ProcessInfoCollection> list;
 if(FAILED(env.As(&eight))||FAILED(eight->GetProcessInfos(&list)))return;
 UINT count=0;list->get_Count(&count);
 wstring data=L"{\"type\":\"processes\",\"pid\":"+std::to_wstring(GetCurrentProcessId())+L",\"children\":[";
 unsigned long long work=0,priv=0;int seen=0;
 auto add=[&](HANDLE handle){
   PROCESS_MEMORY_COUNTERS_EX m{};
   if(GetProcessMemoryInfo(handle,(PROCESS_MEMORY_COUNTERS*)&m,sizeof(m))){work+=m.WorkingSetSize;priv+=m.PrivateUsage;seen++;}
 };
 if(memory)add(GetCurrentProcess());
 for(UINT i=0;i<count;i++){
  ComPtr<ICoreWebView2ProcessInfo> row;
  if(FAILED(list->GetValueAtIndex(i,&row)))continue;
  INT32 pid{};row->get_ProcessId(&pid);
  if(memory){
    HANDLE process=OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION,FALSE,pid);
    if(process){add(process);CloseHandle(process);}
    continue;
  }
  COREWEBVIEW2_PROCESS_KIND type{};row->get_Kind(&type);
  if(data.back()!=L'[')data+=L",";
  data+=L"{\"pid\":"+std::to_wstring(pid)+L",\"kind\":"+std::to_wstring((int)type)+L",\"gpu\":"+(type==COREWEBVIEW2_PROCESS_KIND_GPU?L"true":L"false")+L"}";
 }
 if(memory){
  emit(L"{\"type\":\"memory\",\"bytes\":"+std::to_wstring(priv)+L",\"working\":"+std::to_wstring(work)+L",\"seen\":"+std::to_wstring(seen)+L"}");
 }else emit(data+L"]}");
}
static HRESULT message(ICoreWebView2*,ICoreWebView2WebMessageReceivedEventArgs* args){
 LPWSTR origin=nullptr;args->get_Source(&origin);
 const bool ok=allowed(origin);CoTaskMemFree(origin);
 if(!ok||ending)return S_OK;
 LPWSTR data=nullptr;
 if(FAILED(args->TryGetWebMessageAsString(&data))||!data)return S_OK;
 const wstring s=data;CoTaskMemFree(data);
 if(s==L"fullscreen")PostMessageW(win,toggle,0,0);
 if(s==L"ready"){ready=true;if(!opt.test)KillTimer(win,watchdog);}
 if(s==L"context-loss")fail(L"그래픽 장치와의 연결이 끊겼습니다. 실행 중인 다른 게임을 종료한 후 다시 열어 주세요.");
 if(opt.test&&s==L"minimize-test"){
    PostMessageW(win,WM_SIZE,SIZE_MINIMIZED,0);
    SetTimer(win,7,650,nullptr);
 }
 if(opt.test&&s==L"cancel"){PostMessageW(win,WM_CLOSE,0,0);return S_OK;}
 if(opt.test&&s.size()<8000000&&s.find(L"{\"type\":\"")==0){
  emit(s);
  if(s.find(L"{\"type\":\"boot\"")==0){processes();processes(true);SetTimer(win,5,7000,nullptr);}
  if(s.find(L"{\"type\":\"failure\"")==0){exitCode=2;PostMessageW(win,quit,0,0);}
  if(s.find(L"{\"type\":\"end\"")==0)PostMessageW(win,quit,0,0);
 }
 return S_OK;
}
static wstring profileScript(){
 const auto data=resource(102);
 wstring script=wide(data.ptr,(int)data.size);
 // Only enumerations and bounded integers can come from options().
 return script+L"\n;perf.measure({quality:'"+opt.quality+L"',task:'"+opt.task+L"',runs:"+std::to_wstring(opt.loops)+
 L",display:"+(opt.display?L"true":L"false")+L",duration:"+std::to_wstring(opt.duration)+L"},o=>window.chrome.webview.postMessage(JSON.stringify(o)));";
}
static HRESULT created(HRESULT h,ICoreWebView2Controller* c){
 if(ending)return S_OK;
 if(FAILED(h)||!c){fail(L"WebView2 화면을 만들 수 없습니다.",h);return S_OK;}
 controller=c;
 h=controller->get_CoreWebView2(&page);
 if(FAILED(h)||!page){fail(L"게임 화면을 초기화하지 못했습니다.",h);return S_OK;}
 ComPtr<ICoreWebView2Controller2> c2;
 if(SUCCEEDED(controller.As(&c2)))c2->put_DefaultBackgroundColor({255,22,29,29});
 ComPtr<ICoreWebView2Controller3> c3;
 if(opt.test&&opt.scaleOne&&SUCCEEDED(controller.As(&c3))){
   c3->put_ShouldDetectMonitorScaleChanges(FALSE);c3->put_RasterizationScale(1.);
 }
 ComPtr<ICoreWebView2Controller4> c4;
 if(SUCCEEDED(controller.As(&c4)))c4->put_AllowExternalDrop(FALSE);
 if(opt.test){
   ComPtr<ICoreWebView2_8> sound;
   if(SUCCEEDED(page.As(&sound)))sound->put_IsMuted(TRUE);
 }
 ComPtr<ICoreWebView2Settings> settings;
 if(SUCCEEDED(page->get_Settings(&settings))){
  settings->put_IsStatusBarEnabled(FALSE);
  settings->put_AreDevToolsEnabled(FALSE);
  settings->put_AreDefaultContextMenusEnabled(FALSE);
  settings->put_IsZoomControlEnabled(FALSE);
  settings->put_AreHostObjectsAllowed(FALSE);
  settings->put_IsWebMessageEnabled(TRUE);
  ComPtr<ICoreWebView2Settings3> s3;
  if(SUCCEEDED(settings.As(&s3)))s3->put_AreBrowserAcceleratorKeysEnabled(FALSE);
  ComPtr<ICoreWebView2Settings5> s5;
  if(SUCCEEDED(settings.As(&s5)))s5->put_IsPinchZoomEnabled(FALSE);
  ComPtr<ICoreWebView2Settings6> s6;
  if(SUCCEEDED(settings.As(&s6)))s6->put_IsSwipeNavigationEnabled(FALSE);
 }
 EventRegistrationToken token{};
 page->add_NewWindowRequested(Callback<ICoreWebView2NewWindowRequestedEventHandler>(
 [](ICoreWebView2*,ICoreWebView2NewWindowRequestedEventArgs* args)->HRESULT{return args->put_Handled(TRUE);}).Get(),&token);
 page->add_NavigationStarting(Callback<ICoreWebView2NavigationStartingEventHandler>(
 [](ICoreWebView2*,ICoreWebView2NavigationStartingEventArgs* args)->HRESULT{
   LPWSTR uri=nullptr;args->get_Uri(&uri);const bool pass=allowed(uri);CoTaskMemFree(uri);
   return pass?S_OK:args->put_Cancel(TRUE);
 }).Get(),&token);
 page->add_ProcessFailed(Callback<ICoreWebView2ProcessFailedEventHandler>(
 [](ICoreWebView2*,ICoreWebView2ProcessFailedEventArgs* args)->HRESULT{
   COREWEBVIEW2_PROCESS_FAILED_KIND kind{};args->get_ProcessFailedKind(&kind);
   if(kind==COREWEBVIEW2_PROCESS_FAILED_KIND_BROWSER_PROCESS_EXITED||kind==COREWEBVIEW2_PROCESS_FAILED_KIND_RENDER_PROCESS_EXITED)
     fail(L"화면 처리 과정이 중지되었습니다. 다시 실행해 주세요.");
   if(opt.test)emit(L"{\"type\":\"processFailed\",\"kind\":"+std::to_wstring((int)kind)+L"}");
   return S_OK;
 }).Get(),&token);
 controller->add_AcceleratorKeyPressed(Callback<ICoreWebView2AcceleratorKeyPressedEventHandler>(
 [](ICoreWebView2Controller*,ICoreWebView2AcceleratorKeyPressedEventArgs* args)->HRESULT{
   COREWEBVIEW2_KEY_EVENT_KIND type{};UINT key=0;COREWEBVIEW2_PHYSICAL_KEY_STATUS status{};
   args->get_KeyEventKind(&type);args->get_VirtualKey(&key);args->get_PhysicalKeyStatus(&status);
   const bool down=type==COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN||type==COREWEBVIEW2_KEY_EVENT_KIND_SYSTEM_KEY_DOWN;
   if(key==VK_F11||(key==VK_RETURN&&status.IsMenuKeyDown)){
     args->put_Handled(TRUE);if(down&&!status.WasKeyDown)PostMessageW(win,toggle,0,0);
   }
   if((key==VK_F4&&status.IsMenuKeyDown)||(opt.test&&key==VK_ESCAPE)){
     args->put_Handled(TRUE);if(down)PostMessageW(win,WM_CLOSE,0,0);
   }
   return S_OK;
 }).Get(),&token);
 if(FAILED(h=page->add_WebMessageReceived(Callback<ICoreWebView2WebMessageReceivedEventHandler>(message).Get(),&token))||
    FAILED(h=page->add_WebResourceRequested(Callback<ICoreWebView2WebResourceRequestedEventHandler>(response).Get(),&token))||
    FAILED(h=page->AddWebResourceRequestedFilter(L"*",COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL))){
   fail(L"오프라인 게임 자료를 연결할 수 없습니다.",h);return S_OK;
 }
 page->add_NavigationCompleted(Callback<ICoreWebView2NavigationCompletedEventHandler>(
 [](ICoreWebView2* core,ICoreWebView2NavigationCompletedEventArgs* args)->HRESULT{
   BOOL ok=FALSE;args->get_IsSuccess(&ok);
   if(!ok){fail(L"청명역을 열 수 없습니다.");return S_OK;}
   if(opt.test){
     processes();
     HRESULT result=core->ExecuteScript(profileScript().c_str(),nullptr);
     if(FAILED(result))fail(L"성능 검사를 시작하지 못했습니다.",result);
   }else{
     core->ExecuteScript(L"(()=>{const ok=()=>{if(document.body.dataset.ready||document.getElementById('loading')?.textContent.includes('열 수 없습니다'))chrome.webview.postMessage('ready');else setTimeout(ok,240)};ok()})()",nullptr);
   }
   return S_OK;
 }).Get(),&token);
 resize();
 controller->put_IsVisible(TRUE);
 if(!opt.test&&GetForegroundWindow()==win)controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
 wstring url=home;
 if(opt.test&&opt.task!=L"live"&&opt.task!=L"smoke"&&opt.task!=L"story"&&opt.task!=L"resume")url+=L"#review";
 else if(opt.initialSurvivor)url+=L"#survivor";
 else if(opt.initialTunnel)url+=L"#tunnel";
 if(FAILED(h=page->Navigate(url.c_str())))fail(L"청명역 자료를 열지 못했습니다.",h);
 return S_OK;
}
static HRESULT available(HRESULT h,ICoreWebView2Environment* e){
 if(ending)return S_OK;
 if(FAILED(h)||!e){fail(L"Microsoft Edge WebView2 Runtime을 설치하거나 복구한 후 다시 실행해 주세요.",h);return S_OK;}
 env=e;
 if(opt.test){
  LPWSTR version=nullptr;env->get_BrowserVersionString(&version);
  if(version)emit(wstring(L"{\"type\":\"runtime\",\"version\":\"")+version+L"\"}");
  CoTaskMemFree(version);
 }
 h=env->CreateCoreWebView2Controller(win,Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(created).Get());
 if(FAILED(h))fail(L"WebView2 실행을 준비하지 못했습니다.",h);
 return S_OK;
}
static LRESULT CALLBACK procedure(HWND h,UINT msg,WPARAM w,LPARAM l){
 switch(msg){
 case WM_GETMINMAXINFO:{
  auto m=reinterpret_cast<MINMAXINFO*>(l);
  m->ptMinTrackSize={640,400};return 0;
 }
 case WM_PAINT:{
   PAINTSTRUCT paint{};HDC dc=BeginPaint(h,&paint);
   RECT r;GetClientRect(h,&r);
   HBRUSH brush=CreateSolidBrush(RGB(22,29,29));FillRect(dc,&r,brush);DeleteObject(brush);
   if(!ready){
    auto font=CreateFontW(-MulDiv(17,GetDpiForWindow(h),96),0,0,0,FW_SEMIBOLD,FALSE,FALSE,FALSE,DEFAULT_CHARSET,
     OUT_DEFAULT_PRECIS,CLIP_DEFAULT_PRECIS,CLEARTYPE_QUALITY,DEFAULT_PITCH,L"Malgun Gothic");
    HGDIOBJ last=SelectObject(dc,font);SetBkMode(dc,TRANSPARENT);SetTextColor(dc,RGB(192,224,212));
    DrawTextW(dc,L"청명역을 여는 중…",-1,&r,DT_CENTER|DT_VCENTER|DT_SINGLELINE);SelectObject(dc,last);DeleteObject(font);
   }
   EndPaint(h,&paint);return 0;
 }
 case WM_MOVE:if(controller)controller->NotifyParentWindowPositionChanged();break;
 case WM_SIZE:
   if(controller){
     controller->put_IsVisible(w!=SIZE_MINIMIZED);
     if(w!=SIZE_MINIMIZED)resize();
   }
   return 0;
 case WM_DPICHANGED:{
   if(!full&&!opt.test){
     auto r=reinterpret_cast<RECT*>(l);
     SetWindowPos(h,nullptr,r->left,r->top,r->right-r->left,r->bottom-r->top,SWP_NOACTIVATE|SWP_NOZORDER);
   }
   resize();return 0;
 }
 case WM_SETFOCUS:
  if(controller&&!opt.test)controller->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
  return 0;
 case WM_TIMER:if(w==7&&opt.test){KillTimer(win,7);PostMessageW(win,WM_SIZE,SIZE_RESTORED,0);return 0;}if(w==5&&opt.test){processes(true);return 0;}if(w==watchdog)fail(L"청명역 준비 시간이 너무 깁니다. 그래픽 드라이버와 메모리 여유를 확인해 주세요.",HRESULT_FROM_WIN32(ERROR_TIMEOUT));return 0;
 case toggle:fullscreen();return 0;
 case fatal:if(!opt.test)MessageBoxW(h,errorText.c_str(),title,MB_OK|MB_ICONERROR);PostMessageW(h,quit,0,0);return 0;
 case quit:case WM_CLOSE:
   if(ending)return 0;
   ending=true;KillTimer(h,watchdog);
   if(controller)controller->Close();
   page.Reset();controller.Reset();env.Reset();DestroyWindow(h);return 0;
 case WM_DESTROY:PostQuitMessage(exitCode);return 0;
 }
 return DefWindowProcW(h,msg,w,l);
}
int WINAPI wWinMain(HINSTANCE inst,HINSTANCE,LPWSTR,int show){
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 if(FAILED(CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED)))return 1;
 options();
 WNDCLASSEXW wc{sizeof(wc)};wc.lpfnWndProc=procedure;wc.hInstance=inst;wc.style=CS_HREDRAW|CS_VREDRAW;
 wc.lpszClassName=L"CheongmyeongStation";wc.hCursor=LoadCursorW(nullptr,IDC_ARROW);
 wc.hIcon=LoadIconW(inst,MAKEINTRESOURCEW(1));wc.hIconSm=(HICON)LoadImageW(inst,MAKEINTRESOURCEW(1),IMAGE_ICON,16,16,LR_DEFAULTCOLOR);
 RegisterClassExW(&wc);
 RECT desk{};SystemParametersInfoW(SPI_GETWORKAREA,0,&desk,0);
 auto sw=desk.right-desk.left,sh=desk.bottom-desk.top;
 int width=opt.test?opt.width:std::min(2560,(int)std::min(sw*.88,sh*1.42));
 int height=(width*9+8)/16;
 DWORD style=(opt.test&&opt.task!=L"smoke"?WS_POPUP:WS_OVERLAPPEDWINDOW)|WS_CLIPCHILDREN;
 RECT r{0,0,width,height};AdjustWindowRectExForDpi(&r,style,FALSE,0,GetDpiForSystem());
 int dx=r.right-r.left,dy=r.bottom-r.top;
 win=CreateWindowExW(0,wc.lpszClassName,title,style,desk.left+std::max(0L,(sw-dx)/2),desk.top+std::max(0L,(sh-dy)/2),dx,dy,nullptr,nullptr,inst,nullptr);
 if(!win){CoUninitialize();return 1;}
 if(!opt.test){ShowWindow(win,show);if(opt.initialFull)fullscreen();UpdateWindow(win);}
 else if(opt.display)SetWindowPos(win,HWND_TOP,0,0,0,0,SWP_NOACTIVATE|SWP_NOSIZE|SWP_NOMOVE|SWP_SHOWWINDOW);
 SetTimer(win,watchdog,opt.test?150000+opt.loops*180000:100000,nullptr);
 PWSTR info=nullptr;
 if(FAILED(SHGetKnownFolderPath(FOLDERID_LocalAppData,KF_FLAG_CREATE,nullptr,&info)))fail(L"사용자별 실행 폴더를 찾지 못했습니다.");
 else{
  const bool storyLab=opt.test&&(opt.task==L"story"||opt.task==L"resume");
  wstring folder=wstring(info)+L"\\Cheongmyeong"+(storyLab?L"\\StoryChecks":opt.test?L"\\Measurements":L"\\Player");
  CoTaskMemFree(info);
  const int code=SHCreateDirectoryExW(nullptr,folder.c_str(),nullptr);
  if(code!=ERROR_SUCCESS&&code!=ERROR_ALREADY_EXISTS&&code!=ERROR_FILE_EXISTS)fail(L"사용자별 실행 폴더를 만들지 못했습니다.",HRESULT_FROM_WIN32(code));
  else{
    auto opts=Microsoft::WRL::Make<CoreWebView2EnvironmentOptions>();
    if(opt.test){
      wstring flags=L"--autoplay-policy=no-user-gesture-required";
      if(opt.eco)flags+=L" --force_low_power_gpu";
      opts->put_AdditionalBrowserArguments(flags.c_str());
    }
    const HRESULT h=CreateCoreWebView2EnvironmentWithOptions(nullptr,folder.c_str(),opts.Get(),
      Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(available).Get());
    if(FAILED(h))fail(L"Microsoft Edge WebView2 Runtime을 설치한 다음 청명역을 다시 실행해 주세요.",h);
  }
 }
 MSG msg{};while(GetMessageW(&msg,nullptr,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
 CoUninitialize();
 return exitCode;
}
