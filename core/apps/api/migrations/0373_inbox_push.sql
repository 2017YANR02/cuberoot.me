ALTER TABLE notification_push_devices
    DROP CONSTRAINT notification_push_devices_push_version_check,
    DROP CONSTRAINT notification_push_devices_provider_check,
    DROP CONSTRAINT notification_push_devices_app_id_check,
    DROP CONSTRAINT notification_push_devices_getui_environment,
    ALTER COLUMN client_id TYPE VARCHAR(2048),
    ADD CHECK (push_version IN (1, 2, 3)),
    ADD CHECK (
        (provider = 'getui' AND environment = 'production' AND app_id IN ('me.cuberoot.app', 'me.cuberoot.app.debug'))
        OR (provider = 'apns' AND (app_id IN ('me.cuberoot.app', 'me.cuberoot.app.debug') OR (push_version = 3 AND app_id = 'me.cuberoot.desktop')))
        OR (provider = 'wns' AND environment = 'production' AND push_version = 3 AND app_id = 'me.cuberoot.desktop')
        OR (provider = 'huawei' AND environment = 'production' AND push_version = 3 AND app_id = 'me.cuberoot.app')
    );
