package com.schoolhub.app;

import android.content.Intent;
import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;

import java.util.Collections;

@CapacitorPlugin(name = "OrbitDriveAuth")
public class OrbitDriveAuthPlugin extends Plugin {
    private static final int TOKEN_LIFETIME_SECONDS = 3500;

    @PluginMethod
    public void authorize(PluginCall call) {
        AuthorizationRequest request = AuthorizationRequest.builder()
                .setRequestedScopes(Collections.singletonList(new Scope("https://www.googleapis.com/auth/drive.file")))
                .build();

        Identity.getAuthorizationClient(getActivity()).authorize(request)
                .addOnSuccessListener(result -> {
                    if (result.hasResolution()) {
                        Intent intent = new Intent(getContext(), OrbitAuthorizationActivity.class);
                        intent.putExtra(OrbitAuthorizationActivity.EXTRA_PENDING_INTENT, result.getPendingIntent());
                        startActivityForResult(call, intent, "authorizationResult");
                    } else {
                        resolveToken(call, result);
                    }
                })
                .addOnFailureListener(error -> reject(call, "Google tidak dapat memberikan izin Drive. " + safeMessage(error), error));
    }

    @ActivityCallback
    private void authorizationResult(PluginCall call, ActivityResult activityResult) {
        if (call == null) return;
        if (activityResult.getResultCode() != android.app.Activity.RESULT_OK || activityResult.getData() == null) {
            call.reject("Otorisasi Google Drive dibatalkan.");
            return;
        }
        try {
            AuthorizationResult result = Identity.getAuthorizationClient(getActivity())
                    .getAuthorizationResultFromIntent(activityResult.getData());
            resolveToken(call, result);
        } catch (ApiException error) {
            reject(call, "Otorisasi Google Drive gagal. " + safeMessage(error), error);
        }
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        String token = call.getString("accessToken");
        if (token == null || token.length() < 20) {
            call.reject("Token lokal tidak tersedia untuk memutus sesi.");
            return;
        }
        Identity.getAuthorizationClient(getActivity())
                .clearToken(ClearTokenRequest.builder().setToken(token).build())
                .addOnSuccessListener(ignored -> call.resolve())
                .addOnFailureListener(error -> reject(call, "Cache token Google tidak berhasil dibersihkan. " + safeMessage(error), error));
    }

    private void resolveToken(PluginCall call, AuthorizationResult result) {
        String token = result.getAccessToken();
        if (token == null || token.length() < 20) {
            call.reject("Google tidak mengembalikan token akses Drive yang valid.");
            return;
        }
        JSObject response = new JSObject();
        response.put("accessToken", token);
        response.put("expiresInSeconds", TOKEN_LIFETIME_SECONDS);
        response.put("scope", "https://www.googleapis.com/auth/drive.file");
        call.resolve(response);
    }

    private void reject(PluginCall call, String message, Exception error) {
        call.reject(message, error);
    }

    private String safeMessage(Exception error) {
        String message = error.getMessage();
        if (message == null || message.trim().isEmpty()) return "Coba lagi beberapa saat.";
        return message.length() > 180 ? message.substring(0, 180) : message;
    }
}
