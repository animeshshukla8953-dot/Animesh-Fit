package in.animesh.fit;
import android.app.*;
import android.content.*;
public class Reminder extends BroadcastReceiver {
 public void onReceive(Context c,Intent i){
 NotificationManager m=c.getSystemService(NotificationManager.class);
 m.createNotificationChannel(new NotificationChannel("journal","Journal",3));
 m.notify(1,new Notification.Builder(c,"journal").setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Journal check-in").setContentText("Take a moment to record your day.").setAutoCancel(true).setContentIntent(PendingIntent.getActivity(c,1,new Intent(c,Main.class),PendingIntent.FLAG_IMMUTABLE)).build());
 }
}
