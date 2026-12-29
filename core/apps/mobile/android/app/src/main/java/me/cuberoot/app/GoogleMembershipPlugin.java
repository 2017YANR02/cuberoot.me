package me.cuberoot.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import com.android.billingclient.api.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.*;
import java.util.function.Consumer;
import java.util.concurrent.atomic.AtomicBoolean;

/** Store transport only. The server verifies ownership and grants/acknowledges purchases. */
@CapacitorPlugin(name = "GoogleMembership")
public class GoogleMembershipPlugin extends Plugin implements PurchasesUpdatedListener {
    private static final List<String> IDS = Arrays.asList("me.cuberoot.app.membership.monthly", "me.cuberoot.app.membership.yearly");
    private final Handler main = new Handler(Looper.getMainLooper());
    private BillingClient billing;
    private final PurchaseFlow flow = new PurchaseFlow();

    // The pending call owns the launch state. Always release both before notifying JS.
    static final class PurchaseFlow {
        private PluginCall call;
        private boolean launched;
        private String product;
        private String account;

        boolean begin(PluginCall next, String id, String uid) {
            if (call != null) return false;
            call = next;
            product = id;
            account = uid;
            return true;
        }

        PluginCall finish() {
            PluginCall pending = call;
            call = null;
            launched = false;
            product = null;
            account = null;
            return pending;
        }

        void fail(String message) {
            if (call != null) finish().reject(message);
        }

        void timeout(PluginCall expected) {
            if (call == expected) fail("Purchase confirmation timed out; restore purchases");
        }

        void launching() { launched = true; }
        boolean awaitingResult() { return launched; }
    }

    @Override public void load() {
        billing = BillingClient.newBuilder(getContext()).setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection().build();
    }
    private void ready(PluginCall call, Runnable action) {
        main.post(() -> {
            if (billing.isReady()) { action.run(); return; }
            AtomicBoolean connecting = new AtomicBoolean(true);
            main.postDelayed(() -> { if (connecting.compareAndSet(true, false)) call.reject("Google Play connection timed out"); }, 20_000);
            billing.startConnection(new BillingClientStateListener() {
                public void onBillingSetupFinished(BillingResult result) {
                    if (!connecting.compareAndSet(true, false)) return;
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) action.run();
                    else call.reject("Google Play unavailable", String.valueOf(result.getResponseCode()));
                }
                public void onBillingServiceDisconnected() { /* Next API call reconnects. */ }
            });
        });
    }
    private ProductDetails.SubscriptionOfferDetails baseOffer(ProductDetails product) {
        List<ProductDetails.SubscriptionOfferDetails> offers = product.getSubscriptionOfferDetails();
        if (offers == null) return null;
        String period = product.getProductId().endsWith(".monthly") ? "P1M" : "P1Y";
        for (ProductDetails.SubscriptionOfferDetails offer : offers) {
            List<ProductDetails.PricingPhase> phases = offer.getPricingPhases().getPricingPhaseList();
            // Launch exactly the auto-renewing base price displayed; no hidden trials/offers.
            if (offer.getOfferId() == null && phases.size() == 1
                && phases.get(0).getRecurrenceMode() == ProductDetails.RecurrenceMode.INFINITE_RECURRING
                && period.equals(phases.get(0).getBillingPeriod())) return offer;
        }
        return null;
    }
    private void products(PluginCall call, Consumer<List<ProductDetails>> next) {
        boolean forPurchase = flow.call == call;
        AtomicBoolean waiting = new AtomicBoolean(true);
        Consumer<String> reject = message -> {
            if (!forPurchase) call.reject(message);
            else if (flow.call == call) flow.fail(message);
        };
        main.postDelayed(() -> {
            if (waiting.compareAndSet(true, false)) reject.accept("Google products timed out");
        }, 20_000);
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String id : IDS) products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.SUBS).build());
        billing.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(), (result, details) -> {
            if (!waiting.compareAndSet(true, false)) return;
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                reject.accept("Google products unavailable");
                return;
            }
            next.accept(details.getProductDetailsList());
        });
    }
    @PluginMethod public void products(PluginCall call) {
        ready(call, () -> products(call, details -> {
            JSArray list = new JSArray();
            for (ProductDetails product : details) {
                ProductDetails.SubscriptionOfferDetails offer = baseOffer(product);
                if (offer == null) continue;
                JSObject item = new JSObject();
                item.put("id", product.getProductId()); item.put("displayName", product.getName());
                item.put("displayPrice", offer.getPricingPhases().getPricingPhaseList().get(0).getFormattedPrice());
                list.put(item);
            }
            JSObject response = new JSObject(); response.put("products", list); call.resolve(response);
        }));
    }
    @PluginMethod public void purchases(PluginCall call) {
        ready(call, () -> {
            // Initialization has its own deadline. Start the query timer only once connected.
            AtomicBoolean waiting = new AtomicBoolean(true);
            main.postDelayed(() -> { if (waiting.compareAndSet(true, false)) call.reject("Google purchase query timed out"); }, 45_000);
            billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(), (result, purchases) -> {
                if (!waiting.compareAndSet(true, false)) return;
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { call.reject("Could not query Google purchases"); return; }
                JSArray list = new JSArray();
                for (Purchase purchase : purchases) if (purchase.getProducts().stream().anyMatch(IDS::contains)) list.put(serialize(purchase));
                JSObject response = new JSObject(); response.put("purchases", list); call.resolve(response);
            });
        });
    }
    @PluginMethod public void purchase(PluginCall call) {
        String id = call.getString("productId"); String account = call.getString("obfuscatedAccountId");
        if (!IDS.contains(id) || account == null || !account.matches("[0-9a-f-]{36}")) { call.reject("Invalid purchase request"); return; }
        ready(call, () -> {
            if (!flow.begin(call, id, account)) { call.reject("A purchase is already in progress"); return; }
            // Recovery/renewal belongs in Play subscription management. Do not start a second concurrent plan.
            billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(), (result, owned) -> {
                if (flow.call != call) return;
                if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) { flow.fail("Could not query existing subscriptions"); return; }
                if (owned.stream().anyMatch(p -> p.getProducts().stream().anyMatch(IDS::contains))) { flow.fail("Restore or manage your existing Google subscription first"); return; }
                products(call, details -> main.post(() -> {
                    if (flow.call != call) return;
                    for (ProductDetails product : details) if (id.equals(product.getProductId())) {
                        ProductDetails.SubscriptionOfferDetails offer = baseOffer(product);
                        if (offer == null) break;
                        BillingFlowParams params = BillingFlowParams.newBuilder().setObfuscatedAccountId(account)
                            .setProductDetailsParamsList(Collections.singletonList(BillingFlowParams.ProductDetailsParams.newBuilder()
                                .setProductDetails(product).setOfferToken(offer.getOfferToken()).build())).build();
                        flow.launching();
                        BillingResult launch = billing.launchBillingFlow(getActivity(), params);
                        if (launch.getResponseCode() != BillingClient.BillingResponseCode.OK) { flow.fail("Could not launch Google purchase"); }
                        return;
                    }
                    flow.fail("Product unavailable");
                }));
            });
            main.postDelayed(() -> flow.timeout(call), 150_000);
        });
    }
    private JSObject serialize(Purchase purchase) {
        JSObject result = new JSObject();
        result.put("purchaseToken", purchase.getPurchaseToken());
        result.put("status", purchase.getPurchaseState() == Purchase.PurchaseState.PURCHASED ? "purchased" : "pending");
        AccountIdentifiers account = purchase.getAccountIdentifiers();
        if (account != null) result.put("obfuscatedAccountId", account.getObfuscatedAccountId());
        return result;
    }
    @Override public void onPurchasesUpdated(BillingResult result, List<Purchase> purchases) {
        notifyListeners("transactionAvailable", new JSObject());
        if (!flow.awaitingResult()) return;
        if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            JSObject response = new JSObject(); response.put("status", "cancelled"); flow.finish().resolve(response); return;
        }
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK || purchases == null) { flow.fail("Google purchase not confirmed; restore purchases"); return; }
        for (Purchase purchase : purchases) {
            AccountIdentifiers account = purchase.getAccountIdentifiers();
            if (purchase.getProducts().contains(flow.product) && account != null && flow.account.equals(account.getObfuscatedAccountId())) {
                flow.finish().resolve(serialize(purchase)); return;
            }
        }
        flow.fail("Purchase account mismatch");
    }
    @PluginMethod public void manage(PluginCall call) {
        main.post(() -> {
            try {
                getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/account/subscriptions?package=me.cuberoot.app")));
                call.resolve();
            } catch (RuntimeException error) { call.reject("Subscription management unavailable"); }
        });
    }
    @Override protected void handleOnDestroy() {
        main.removeCallbacksAndMessages(null);
        flow.fail("App closed; restore purchases");
        if (billing != null) billing.endConnection();
    }
}
