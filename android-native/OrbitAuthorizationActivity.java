package com.schoolhub.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Bundle;

import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;

public class OrbitAuthorizationActivity extends AppCompatActivity {
    public static final String EXTRA_PENDING_INTENT = "com.schoolhub.app.ORBIT_PENDING_INTENT";
    private ActivityResultLauncher<IntentSenderRequest> launcher;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        launcher = registerForActivityResult(
                new ActivityResultContracts.StartIntentSenderForResult(),
                this::onAuthorizationFinished
        );
        if (savedInstanceState == null) {
            PendingIntent pendingIntent = getIntent().getParcelableExtra(EXTRA_PENDING_INTENT);
            if (pendingIntent == null) {
                setResult(Activity.RESULT_CANCELED);
                finish();
                return;
            }
            try {
                launcher.launch(new IntentSenderRequest.Builder(pendingIntent.getIntentSender()).build());
            } catch (Exception error) {
                setResult(Activity.RESULT_CANCELED);
                finish();
            }
        }
    }

    private void onAuthorizationFinished(ActivityResult result) {
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            setResult(Activity.RESULT_OK, result.getData());
        } else {
            setResult(Activity.RESULT_CANCELED);
        }
        finish();
    }
}
