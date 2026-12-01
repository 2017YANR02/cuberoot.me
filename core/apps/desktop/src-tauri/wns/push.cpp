// MSIX + Windows App SDK. The Windows notification platform displays the
// server's protocol-activated toast even when the desktop process is closed.
#include <winrt/Microsoft.Windows.PushNotifications.h>
#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.UI.Notifications.h>
#include <algorithm>
#include <chrono>
#include <mutex>
#include <string>

using namespace winrt;
using namespace Microsoft::Windows::PushNotifications;
using namespace Windows::Foundation;
using namespace Windows::UI::Notifications;

namespace {
    std::mutex state;
    PushNotificationChannel channel{nullptr};
    bool registered = false;
    std::chrono::steady_clock::time_point refreshed;

    struct Apartment {
        Apartment() { init_apartment(apartment_type::multi_threaded); }
        ~Apartment() { uninit_apartment(); }
    };
}

// Return -1 on transient SDK failures, 0 if unavailable, 1 if system disabled,
// or 2 if permitted. Only a WNS-issued URI is copied to the caller's buffer.
extern "C" int cuberoot_wns(int action, const char* remote_id, char* uri, size_t size) noexcept {
    try {
        Apartment apartment;
        std::lock_guard lock(state);
        if (!PushNotificationManager::IsSupported()) return 0;
        auto manager = PushNotificationManager::Default();
        if (action == 2) {
            if (channel) {
                try { channel.Close(); } catch (hresult_error const&) { /* Already closed by WNS. */ }
                channel = nullptr;
            }
            if (registered) {
                try { manager.UnregisterAll(); } catch (hresult_error const&) { /* Still revoke the server binding. */ }
                registered = false;
            }
            try { ToastNotificationManager::History().Clear(); } catch (hresult_error const&) {}
            return 1;
        }
        if (ToastNotificationManager::CreateToastNotifier().Setting() != NotificationSetting::Enabled) return 1;
        auto now = std::chrono::steady_clock::now();
        bool renew = !channel || now - refreshed > std::chrono::hours(24);
        if (action == 1 && renew) {
            if (!registered) { manager.Register(); registered = true; }
            auto op = manager.CreateChannelAsync(guid(std::string_view(remote_id)));
            if (op.wait_for(std::chrono::seconds(15)) != AsyncStatus::Completed) {
                op.Cancel();
                return -1;
            }
            auto result = op.GetResults();
            if (result.Status() != PushNotificationChannelStatus::CompletedSuccess) return -1;
            channel = result.Channel();
            refreshed = now;
            renew = false;
        }
        if (!renew) {
            auto value = to_string(channel.Uri().AbsoluteUri());
            if (value.empty() || value.size() >= size) return -1;
            std::copy(value.begin(), value.end(), uri);
            uri[value.size()] = 0;
        }
        return 2;
    } catch (...) { return -1; }
}
