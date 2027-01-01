package in.animesh.fit;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.graphics.drawable.Icon;
import android.os.*;
import android.net.Uri;
import android.webkit.*;
import android.widget.*;
import java.util.Calendar;
import java.io.*;
public class Main extends Activity{
 WebView web;
 ValueCallback<Uri[]> picker;
 PermissionRequest mic;
 String payload;
 boolean checking,hide;
 static final String ROOT="https://appassets.androidplatform.net/";
 public void onCreate(Bundle b){
 super.onCreate(b);
 getWindow().addFlags(8192);
 web=new WebView(this);
 FrameLayout frame=new FrameLayout(this);
 frame.setFitsSystemWindows(true);frame.addView(web);setContentView(frame);
 WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
 web.setWebViewClient(new WebViewClient(){
 public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}
 public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
 String u=req.getUrl().toString();
 if(u.startsWith(ROOT)&&!u.contains("..")){
 String f=u.substring(ROOT.length());
 String type=f.endsWith(".js")?"application/javascript":f.endsWith(".css")?"text/css":f.endsWith(".png")?"image/png":"text/html";
 try{return new WebResourceResponse(type,"UTF-8",getAssets().open(f));}catch(Exception ignored){}
 }
 return new WebResourceResponse("text/plain","UTF-8",null);
 }});
 web.setWebChromeClient(new WebChromeClient(){
 public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){
 if(picker!=null)picker.onReceiveValue(null);picker=cb;
 startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),1);return true;}
 public void onPermissionRequest(PermissionRequest r){
 if(!ROOT.startsWith(r.getOrigin().toString())||r.getResources().length!=1||!r.getResources()[0].equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)){r.deny();return;}
 if(checkSelfPermission("android.permission.RECORD_AUDIO")==0)r.grant(r.getResources());
 else{mic=r;requestPermissions(new String[]{"android.permission.RECORD_AUDIO"},5);}
 }
 });
 web.addJavascriptInterface(this,"Fit");hide=locked();web.loadUrl(ROOT+"index.html");
 }
 public void onRequestPermissionsResult(int n,String[] p,int[] g){if(n==5&&mic!=null){if(g.length>0&&g[0]==0)mic.grant(mic.getResources());else mic.deny();mic=null;}}
 public void onStop(){if(locked()&&!checking){hide=true;web.setVisibility(4);}super.onStop();}
 public void onResume(){super.onResume();if(hide&&!checking){web.setVisibility(4);checking=true;Intent i=getSystemService(KeyguardManager.class).createConfirmDeviceCredentialIntent("Unlock Fit",null);if(i==null)finish();else startActivityForResult(i,3);}}
 public void onActivityResult(int n,int result,Intent i){
 if(n==3){checking=false;if(result!=RESULT_OK){finish();return;}hide=false;web.setVisibility(0);}
 if(n==1&&picker!=null){picker.onReceiveValue(FileChooserParamsCompat(result,i));picker=null;}
 if(n==2){if(result==RESULT_OK&&i!=null&&payload!=null){try(OutputStream out=getContentResolver().openOutputStream(i.getData())){out.write(payload.getBytes("UTF-8"));toast("Saved");}catch(Exception e){toast("Save failed");}}payload=null;}
 }
 Uri[] FileChooserParamsCompat(int r,Intent i){return WebChromeClient.FileChooserParams.parseResult(r,i);}
 void toast(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());}
 @JavascriptInterface public boolean locked(){return getPreferences(0).getBoolean("lock",false);}
 @JavascriptInterface public void lock(boolean v){if(v&&!getSystemService(KeyguardManager.class).isDeviceSecure()){toast("Set a phone screen lock first");return;}getPreferences(0).edit().putBoolean("lock",v).apply();}
 @JavascriptInterface public void save(String name,String body){runOnUiThread(()->{payload=body;startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(name.endsWith(".json")?"application/json":"text/csv").putExtra(Intent.EXTRA_TITLE,name),2);});}
 @JavascriptInterface public void share(String text){runOnUiThread(()->startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"Share weekly summary")));}
 @JavascriptInterface public void shortcut(String name){runOnUiThread(()->{ShortcutManager m=getSystemService(ShortcutManager.class);if(m.isRequestPinShortcutSupported())m.requestPinShortcut(new ShortcutInfo.Builder(this,"journal"+name.hashCode()).setShortLabel(name+" Fit").setIcon(Icon.createWithResource(this,getApplicationInfo().icon)).setIntent(new Intent(this,Main.class).setAction(Intent.ACTION_VIEW)).build(),null);else toast("Shortcut unavailable on this launcher");});}
 @JavascriptInterface public void remind(String time){runOnUiThread(()->{
 AlarmManager m=getSystemService(AlarmManager.class);PendingIntent pi=PendingIntent.getBroadcast(this,0,new Intent(this,Reminder.class),PendingIntent.FLAG_IMMUTABLE);m.cancel(pi);
 if(time.isEmpty())return;
 if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},6);
 Calendar c=Calendar.getInstance();c.set(11,Integer.parseInt(time.substring(0,2)));c.set(12,Integer.parseInt(time.substring(3)));c.set(13,0);if(c.getTimeInMillis()<=System.currentTimeMillis())c.add(5,1);
 m.setInexactRepeating(AlarmManager.RTC_WAKEUP,c.getTimeInMillis(),AlarmManager.INTERVAL_DAY,pi);
 });}
 public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
}
