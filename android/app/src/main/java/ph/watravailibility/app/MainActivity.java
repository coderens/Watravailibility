package ph.watravailibility.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.graphics.Insets;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private WebView view;
    private byte[] export;
    static final String HOME = "https://appassets.androidplatform.net/index.html";
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        view=new WebView(this);
        frame.addView(view, new FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT >= 30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,insets)->{
                Insets p=insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(p.left,p.top,p.right,p.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings w=view.getSettings();
        w.setDomStorageEnabled(true);
        w.setJavaScriptEnabled(true);
        w.setAllowFileAccess(false);
        w.setAllowContentAccess(false);
        w.setGeolocationEnabled(false);
        w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        w.setCacheMode(WebSettings.LOAD_NO_CACHE);
        view.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest request){
                if(HOME.equals(request.getUrl().toString())){
                    try{return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
                    catch(IOException ex){return reject();}
                }
                if(request.isForMainFrame() || "appassets.androidplatform.net".equals(request.getUrl().getHost()))return reject();
                return null;
            }
            private WebResourceResponse reject(){return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,new ByteArrayInputStream(new byte[0]));}
        });
        view.addJavascriptInterface(new Bridge(),"AndroidHost");
        view.loadUrl(HOME);
    }
    private final class Bridge {
        @JavascriptInterface public void configure(String url,String code,boolean enabled,boolean fil){
            SyncJob.configure(MainActivity.this,url,code,enabled,fil);
        }
        @JavascriptInterface public void permission(){
            if(Build.VERSION.SDK_INT>=33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
                runOnUiThread(()->requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},1));
        }
        @JavascriptInterface public void alert(String key,String message){SyncJob.show(MainActivity.this,key,message);}
        @JavascriptInterface public void exportData(String data){
            if(data==null || data.length()>2000000)return;
            runOnUiThread(()->{
                export=data.getBytes(StandardCharsets.UTF_8);
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,"watr-results.json");
                startActivityForResult(i,7);
            });
        }
    }
    @Override protected void onActivityResult(int id,int result,Intent data){
        super.onActivityResult(id,result,data);
        if(id!=7)return;
        if(result==RESULT_OK && data!=null && export!=null && data.getData()!=null){
            try(OutputStream out=getContentResolver().openOutputStream(data.getData())){
                if(out!=null)out.write(export);
            }catch(IOException ex){Toast.makeText(this,"Failed to save file",Toast.LENGTH_LONG).show();}
        }
        export=null;
    }
    @Override public void onBackPressed(){
        view.evaluateJavascript("window.appBack && window.appBack()",r->{if(!"true".equals(r))finish();});
    }
    @Override protected void onResume(){super.onResume();if(view!=null)view.onResume();}
    @Override protected void onPause(){if(view!=null)view.onPause();super.onPause();}
    @Override protected void onDestroy(){view.removeJavascriptInterface("AndroidHost");view.destroy();super.onDestroy();}
}
