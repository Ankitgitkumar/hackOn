package com.pocketbuddy.ai;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;

import java.util.ArrayList;
import java.util.Locale;

public class VoiceRecognitionBridge {

    private final Activity activity;
    private final WebView webView;
    private SpeechRecognizer recognizer;

    public VoiceRecognitionBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    @JavascriptInterface
    public boolean isAvailable() {
        return SpeechRecognizer.isRecognitionAvailable(activity);
    }

    @JavascriptInterface
    public void startListening(String languageTag) {
        activity.runOnUiThread(() -> {
            if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                dispatchError("not-allowed");
                return;
            }

            if (!SpeechRecognizer.isRecognitionAvailable(activity)) {
                dispatchError("not-supported");
                return;
            }

            stopRecognizer();
            recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) { dispatchStatus("ready"); }
                @Override public void onBeginningOfSpeech() { dispatchStatus("recording"); }
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() { dispatchStatus("processing"); }
                @Override public void onEvent(int eventType, Bundle params) {}

                @Override
                public void onPartialResults(Bundle partialResults) {
                    dispatchTranscript(firstResult(partialResults), false);
                }

                @Override
                public void onResults(Bundle results) {
                    dispatchTranscript(firstResult(results), true);
                    stopRecognizer();
                }

                @Override
                public void onError(int error) {
                    dispatchError(mapError(error));
                    stopRecognizer();
                }
            });

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, normalizeLanguage(languageTag));
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
            recognizer.startListening(intent);
        });
    }

    @JavascriptInterface
    public void stopListening() {
        activity.runOnUiThread(this::stopRecognizer);
    }

    public void destroy() {
        activity.runOnUiThread(this::stopRecognizer);
    }

    private void stopRecognizer() {
        if (recognizer != null) {
            recognizer.stopListening();
            recognizer.destroy();
            recognizer = null;
        }
    }

    private String firstResult(Bundle bundle) {
        if (bundle == null) return "";
        ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return matches == null || matches.isEmpty() ? "" : matches.get(0);
    }

    private String normalizeLanguage(String languageTag) {
        if (languageTag == null || languageTag.trim().isEmpty()) {
            return "en-IN";
        }
        return Locale.forLanguageTag(languageTag).toLanguageTag();
    }

    private String mapError(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "audio";
            case SpeechRecognizer.ERROR_CLIENT:
                return "client";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "not-allowed";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "network";
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "no-speech";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "busy";
            case SpeechRecognizer.ERROR_SERVER:
                return "server";
            default:
                return "unknown";
        }
    }

    private void dispatchStatus(String status) {
        dispatch("pocketbuddyVoiceStatus", "{status:" + quote(status) + "}");
    }

    private void dispatchError(String error) {
        dispatch("pocketbuddyVoiceError", "{error:" + quote(error) + "}");
    }

    private void dispatchTranscript(@NonNull String transcript, boolean isFinal) {
        if (transcript.trim().isEmpty()) return;
        dispatch("pocketbuddyVoiceResult", "{transcript:" + quote(transcript) + ",isFinal:" + isFinal + "}");
    }

    private void dispatch(String eventName, String detailJson) {
        webView.post(() -> webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('" + eventName + "', { detail: " + detailJson + " }))",
                null
        ));
    }

    private String quote(String value) {
        return "'" + value.replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ") + "'";
    }
}
