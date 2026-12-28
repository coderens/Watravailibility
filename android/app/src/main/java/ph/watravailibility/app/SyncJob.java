package ph.watravailibility.app;

import android.app.*;
import android.app.job.*;
import android.content.*;
import org.json.JSONArray;
import org.json.JSONObject;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Best-effort Android background refresh. The in-app inbox is authoritative. */
public final class SyncJob extends JobService {
    static final String PREF="updates", CHANNEL="supply";
    static final int JOB=831;
    private volatile boolean stopped;
    static synchronized void configure(Context ctx,String url,String code,boolean enabled,boolean fil){
        SharedPreferences p=ctx.getSharedPreferences(PREF,0);
        JobScheduler scheduler=ctx.getSystemService(JobScheduler.class);
        if(!enabled || !url.startsWith("https://")){
            if(p.contains("url")){scheduler.cancel(JOB);p.edit().clear().apply();}
            return;
        }
        if(!code.equals(p.getString("code",""))||!url.equals(p.getString("url","")))
            p.edit().clear().putLong("start",System.currentTimeMillis()/1000).putString("code",code).putString("url",url).apply();
        p.edit().putBoolean("fil",fil).apply();
        if(scheduler.getPendingJob(JOB)==null)
            scheduler.schedule(new JobInfo.Builder(JOB,new ComponentName(ctx,SyncJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15*60*1000L).build());
    }
    static synchronized void show(Context c,String key,String text){
        SharedPreferences p=c.getSharedPreferences(PREF,0);
        if(!p.contains("url")||key.equals(p.getString("last","")))return;
        NotificationManager mgr=c.getSystemService(NotificationManager.class);
        if(!mgr.areNotificationsEnabled())return;
        mgr.createNotificationChannel(new NotificationChannel(CHANNEL,"Water availability",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open=PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.notice).setContentTitle("Watravailibility")
            .setVisibility(Notification.VISIBILITY_PRIVATE).setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true).build();
        mgr.notify(372,n);
        p.edit().putString("last",key).apply();
    }
    @Override public boolean onStartJob(JobParameters params){
        stopped=false;
        new Thread(()->{
            SharedPreferences p=getSharedPreferences(PREF,0);
            String server=p.getString("url",""),code=p.getString("code","");
            HttpsURLConnection con=null;
            try{
                if(server.isEmpty())return;
                con=(HttpsURLConnection)new URL(server+"/api/state").openConnection();
                con.setInstanceFollowRedirects(false);
                con.setRequestProperty("Authorization","Bearer "+code);
                con.setConnectTimeout(8000);con.setReadTimeout(8000);
                if(con.getResponseCode()==401){if(code.equals(p.getString("code","")))configure(this,"","",false,false);return;}
                if(con.getResponseCode()!=200)return;
                StringBuilder result=new StringBuilder();
                try(BufferedReader reader=new BufferedReader(new InputStreamReader(con.getInputStream(),StandardCharsets.UTF_8))){
                    char[] buf=new char[4096]; int n;
                    while((n=reader.read(buf))!=-1){result.append(buf,0,n);if(result.length()>512000)return;}
                }
                JSONObject data=new JSONObject(result.toString());
                JSONArray rows=data.getJSONArray("inbox");
                if(rows.length()==0||stopped||data.getJSONObject("user").getLong("alerts")==0||!code.equals(p.getString("code","")))return;
                JSONObject a=rows.getJSONObject(0);
                if(a.getLong("stamp")<p.getLong("start",Long.MAX_VALUE)||data.getLong("time")-a.getLong("stamp")>1800)return;
                String zone=a.getString("zone");
                show(this,a.getString("id"),p.getBoolean("fil",false)?"May ulat ng normal na daloy sa Sona "+zone+". Suriin ang gripo.":"Normal flow reported in Zone "+zone+". Check your tap.");
            }catch(Exception ignored){/* Retry during the next scheduled window. */}
            finally{if(con!=null)con.disconnect();if(!stopped)jobFinished(params,false);}
        }).start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters params){stopped=true;return true;}
}
