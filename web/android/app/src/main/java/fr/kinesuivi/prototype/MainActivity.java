package fr.kinesuivi.prototype;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Bouton (ou geste) « retour » d'Android : sans ce code, il fermerait l'app, même au
        // milieu d'une séance. Ici, il revient à la page précédente de l'app comme dans un
        // navigateur, et ne quitte l'app (comportement normal d'Android) que depuis la
        // première page. Fait sans plugin supplémentaire (@capacitor/app non nécessaire).
        getOnBackPressedDispatcher().addCallback(
            this,
            new OnBackPressedCallback(true) {
                @Override
                public void handleOnBackPressed() {
                    WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                    if (webView != null && webView.canGoBack()) {
                        webView.goBack();
                    } else {
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                        setEnabled(true);
                    }
                }
            }
        );
    }
}
