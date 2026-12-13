package io.github.lfquerobin.lume;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String CATALOG = "https://lfquerobin.github.io/lume/catalog/";
    private static final int OPEN = 10, SAVE = 11;
    private WebView web;
    private TextToSpeech speech;
    private boolean initialized;
    private String backup;
    private ValueCallback<Uri[]> picker;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((view,insets)->{
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                return intercept(req);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){
                Uri uri = req.getUrl();
                if (uri.toString().split("#",2)[0].equals(ORIGIN+"/index.html"))return false;
                if (req.isForMainFrame() && req.hasGesture() && "https".equals(uri.getScheme())){
                    try { startActivity(new Intent(Intent.ACTION_VIEW,uri)); }
                    catch(Exception ex){notice("Nenhum navegador disponível.");}
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=callback;
                Intent open = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});
                try {startActivityForResult(open,OPEN);}
                catch(Exception e){picker=null;callback.onReceiveValue(null);notice("Seletor de arquivos indisponível.");}
                return true;
            }
        });
        web.addJavascriptInterface(new NativeActions(),"LumeAndroid");
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        web.loadUrl(ORIGIN+"/index.html");
        speech=new TextToSpeech(getApplicationContext(), result->runOnUiThread(()->setupSpeech(result)));
    }

    private WebResourceResponse unavailable(){
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
    }
    private WebResourceResponse intercept(WebResourceRequest req){
        Uri uri=req.getUrl();
        if(!req.getMethod().equals("GET") || !uri.toString().startsWith(ORIGIN+"/"))return unavailable();
        String path=uri.getPath().substring(1);
        try {
            if(path.matches("updates/(manifest|[a-z0-9-]+\\.[0-9a-f]{64})\\.json")){
                HttpsURLConnection connection=(HttpsURLConnection)new URL(CATALOG+path.substring(8)).openConnection();
                connection.setConnectTimeout(5000);
                connection.setReadTimeout(10000);
                connection.setInstanceFollowRedirects(false);
                connection.setUseCaches(false);
                try {
                    if(connection.getResponseCode()!=200)return unavailable();
                    try(InputStream in=connection.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                        byte[] chunk=new byte[8192];
                        int n;
                        while((n=in.read(chunk))!=-1){
                            if(out.size()+n>16000000)return unavailable();
                            out.write(chunk,0,n);
                        }
                        return new WebResourceResponse("application/json","UTF-8",new ByteArrayInputStream(out.toByteArray()));
                    }
                } finally {connection.disconnect();}
            }
            if(!path.matches("(index\\.html|library\\.json|icon(-192|-512)?\\.(png|svg)|manifest\\.webmanifest|index-[A-Za-z0-9_-]+\\.(css|js))"))return unavailable();
            String type=path.endsWith(".js")?"text/javascript":path.endsWith(".css")?"text/css":
                path.endsWith(".html")?"text/html":path.endsWith(".png")?"image/png":
                path.endsWith(".svg")?"image/svg+xml":"application/json";
            return new WebResourceResponse(type,"UTF-8",getAssets().open(path));
        }catch(IOException e){return unavailable();}
    }

    private void notice(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());}
    private void setupSpeech(int result){
        if(result!=TextToSpeech.SUCCESS||speech==null)return;
        speech.setOnUtteranceProgressListener(new UtteranceProgressListener(){
            @Override public void onStart(String id){}
            @Override public void onDone(String id){spoken(id,false);}
            @Override public void onError(String id){spoken(id,true);}
            @Override public void onStop(String id,boolean interrupted){spoken(id,false);}
        });
        try{
            Voice selected=null;
            for(Voice v:speech.getVoices()){
                if(!"en".equals(v.getLocale().getLanguage())||v.isNetworkConnectionRequired()||
                    v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))continue;
                if(selected==null||Locale.US.equals(v.getLocale()))selected=v;
            }
            initialized=selected!=null && speech.setVoice(selected)==TextToSpeech.SUCCESS;
        }catch(RuntimeException ignored){initialized=false;}
    }
    private void spoken(String id,boolean failed){
        runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript(
            "window.lumeSpoken?.("+JSONObject.quote(id)+","+failed+")",null);});
    }
    private final class NativeActions {
        @JavascriptInterface public void say(String id,String text,boolean slow){
            runOnUiThread(()->{
                if(!initialized||speech==null){spoken(id,true);return;}
                speech.setSpeechRate(slow?.75f:1f);
                if(speech.speak(text,TextToSpeech.QUEUE_FLUSH,null,id)==TextToSpeech.ERROR)spoken(id,true);
            });
        }
        @JavascriptInterface public void silence(){
            runOnUiThread(()->{if(speech!=null)speech.stop();});
        }
        @JavascriptInterface public void saveBackup(String name,String json){
            runOnUiThread(()->{
                if(backup!=null||!name.matches("lume-[0-9TZ.\\-]+\\.json"))return;
                backup=json;
                Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE,name);
                try{startActivityForResult(save,SAVE);}
                catch(Exception ex){backup=null;notice("Não foi possível abrir o seletor de arquivos.");}
            });
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(request==OPEN && picker!=null){
            picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;
        }else if(request==SAVE){
            String json=backup;backup=null;
            if(uri==null||json==null)return;
            final Uri target=uri;
            new Thread(()->{
                try{
                    try(OutputStream out=getContentResolver().openOutputStream(target,"wt")){
                        out.write(json.getBytes(StandardCharsets.UTF_8));
                    }
                    notice("Cópia salva.");
                }catch(Exception ex){notice("Falha ao salvar a cópia. Tente outro destino.");}
            }).start();
        }
    }
    private void handleBack(){
        web.evaluateJavascript("Boolean(window.lumeBack?.())", value->{
            if("true".equals(value))return;
            if(web.canGoBack())web.goBack();else moveTaskToBack(true);
        });
    }
    @Override public void onBackPressed(){handleBack();}
    @Override protected void onPause(){if(speech!=null)speech.stop();web.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();web.onResume();}
    @Override protected void onDestroy(){
        if(speech!=null){speech.shutdown();speech=null;}
        if(picker!=null)picker.onReceiveValue(null);
        web.destroy();super.onDestroy();
    }
}
