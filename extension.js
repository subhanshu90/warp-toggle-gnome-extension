import GObject from 'gi://GObject';
import St from 'gi://St';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Clutter from 'gi://Clutter';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

let extensionPath = '';

const WarpStatus = {
    CONNECTED: 'Connected',
    DISCONNECTED: 'Disconnected',
    CONNECTING: 'Connecting',
    DISCONNECTING: 'Disconnecting'
};

const WarpIndicator = GObject.registerClass(
class WarpIndicator extends PanelMenu.Button {
    _init() {
        super._init(0.0, 'Cloudflare WARP');

        // Create icon using custom WARP icon
        this._icon = new St.Icon({
            gicon: Gio.icon_new_for_string(`${extensionPath}/icons/warp-disconnected-symbolic.svg`),
            style_class: 'system-status-icon',
        });
        this.add_child(this._icon);

        // Status variables
        this._status = WarpStatus.DISCONNECTED;
        this._accountType = 'Unknown';
        this._deviceId = '';
        this._isRegistered = false;

        // Build menu
        this._buildMenu();

        // Initial status check
        this._updateStatus();

        // Poll status every 5 seconds
        this._timeoutId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 5, () => {
            this._updateStatus();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _buildMenu() {
        // Status section
        this._statusLabel = new St.Label({
            text: 'Status: Checking...',
            style_class: 'warp-status-label'
        });
        
        let statusItem = new PopupMenu.PopupBaseMenuItem({reactive: false});
        statusItem.add_child(this._statusLabel);
        this.menu.addMenuItem(statusItem);

        // Account info
        this._accountLabel = new St.Label({
            text: 'Account: Unknown',
            style_class: 'warp-account-label'
        });
        
        let accountItem = new PopupMenu.PopupBaseMenuItem({reactive: false});
        accountItem.add_child(this._accountLabel);
        this.menu.addMenuItem(accountItem);

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        // Connect/Disconnect toggle
        this._toggleItem = new PopupMenu.PopupSwitchMenuItem('Connect', false);
        this._toggleItem.connect('toggled', (item, state) => {
            this._onToggle(state);
        });
        this.menu.addMenuItem(this._toggleItem);

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        // Registration section
        let registrationLabel = new St.Label({
            text: 'Registration',
            style_class: 'popup-menu-item-label',
            style: 'font-weight: bold;'
        });
        let registrationHeader = new PopupMenu.PopupBaseMenuItem({reactive: false});
        registrationHeader.add_child(registrationLabel);
        this.menu.addMenuItem(registrationHeader);

        // Register button
        this._registerItem = new PopupMenu.PopupMenuItem('Register Device');
        this._registerItem.connect('activate', () => {
            this._executeCommand(['warp-cli', 'registration', 'new'], 'Registering device...');
        });
        this.menu.addMenuItem(this._registerItem);

        // Delete registration
        this._deleteRegItem = new PopupMenu.PopupMenuItem('Delete Registration');
        this._deleteRegItem.connect('activate', () => {
            this._executeCommand(['warp-cli', 'registration', 'delete'], 'Deleting registration...');
        });
        this.menu.addMenuItem(this._deleteRegItem);

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        // Mode submenu
        let modeSubmenu = new PopupMenu.PopupSubMenuMenuItem('Mode');
        
        this._modeWarp = new PopupMenu.PopupMenuItem('WARP');
        this._modeWarp.connect('activate', () => {
            this._executeCommand(['warp-cli', 'mode', 'warp'], 'Setting mode to WARP...');
        });
        modeSubmenu.menu.addMenuItem(this._modeWarp);

        this._modeDoh = new PopupMenu.PopupMenuItem('DNS over HTTPS');
        this._modeDoh.connect('activate', () => {
            this._executeCommand(['warp-cli', 'mode', 'doh'], 'Setting mode to DoH...');
        });
        modeSubmenu.menu.addMenuItem(this._modeDoh);

        this._modeWarpDoh = new PopupMenu.PopupMenuItem('WARP + DoH');
        this._modeWarpDoh.connect('activate', () => {
            this._executeCommand(['warp-cli', 'mode', 'warp+doh'], 'Setting mode to WARP+DoH...');
        });
        modeSubmenu.menu.addMenuItem(this._modeWarpDoh);

        this._modeProxy = new PopupMenu.PopupMenuItem('Proxy');
        this._modeProxy.connect('activate', () => {
            this._executeCommand(['warp-cli', 'mode', 'proxy'], 'Setting mode to Proxy...');
        });
        modeSubmenu.menu.addMenuItem(this._modeProxy);

        this.menu.addMenuItem(modeSubmenu);

        this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

        // Settings button
        let settingsItem = new PopupMenu.PopupMenuItem('Open Settings');
        settingsItem.connect('activate', () => {
            this._showNotification('Opening warp-cli settings...', 'Use warp-cli settings --help for options');
        });
        this.menu.addMenuItem(settingsItem);

        // Refresh button
        let refreshItem = new PopupMenu.PopupMenuItem('Refresh Status');
        refreshItem.connect('activate', () => {
            this._updateStatus();
        });
        this.menu.addMenuItem(refreshItem);
    }

    _updateStatus() {
        try {
            // Get status
            let [success, stdout] = GLib.spawn_command_line_sync('warp-cli status');
            if (success) {
                let output = new TextDecoder().decode(stdout);
                
                // Parse status
                if (output.includes('Status update: Connected')) {
                    this._status = WarpStatus.CONNECTED;
                    this._icon.style_class = 'system-status-icon warp-connected';
                    this._icon.gicon = Gio.icon_new_for_string(`${extensionPath}/icons/warp-connected-symbolic.svg`);
                } else if (output.includes('Status update: Connecting')) {
                    this._status = WarpStatus.CONNECTING;
                    this._icon.gicon = Gio.icon_new_for_string(`${extensionPath}/icons/warp-connecting-symbolic.svg`);
                } else {
                    this._status = WarpStatus.DISCONNECTED;
                    this._icon.style_class = 'system-status-icon warp-disconnected';
                    this._icon.gicon = Gio.icon_new_for_string(`${extensionPath}/icons/warp-disconnected-symbolic.svg`);
                }

                // Parse account type
                let accountMatch = output.match(/Account type: (.+)/);
                if (accountMatch) {
                    this._accountType = accountMatch[1].trim();
                }
            }

            // Get registration info
            [success, stdout] = GLib.spawn_command_line_sync('warp-cli registration show');
            if (success) {
                let output = new TextDecoder().decode(stdout);
                this._isRegistered = output.includes('Device ID:');
                
                // Parse device ID
                let deviceMatch = output.match(/Device ID: (.+)/);
                if (deviceMatch) {
                    this._deviceId = deviceMatch[1].trim().substring(0, 8);
                }
            }

            this._updateUI();
        } catch (e) {
            log(`WARP Extension: Error updating status: ${e}`);
        }
    }

    _updateUI() {
        // Update status label
        let statusText = `Status: ${this._status}`;
        this._statusLabel.text = statusText;

        // Update account label
        let accountText = `Account: ${this._accountType}`;
        if (this._deviceId) {
            accountText += ` (${this._deviceId}...)`;
        }
        this._accountLabel.text = accountText;

        // Update toggle without triggering the callback
        this._toggleItem.setToggleState(this._status === WarpStatus.CONNECTED);
        
        // Update toggle label
        this._toggleItem.label.text = this._status === WarpStatus.CONNECTED ? 'Disconnect' : 'Connect';

        // Update registration buttons
        this._registerItem.setSensitive(!this._isRegistered);
        this._deleteRegItem.setSensitive(this._isRegistered);
    }

    _onToggle(state) {
        if (state && this._status !== WarpStatus.CONNECTED) {
            this._connect();
        } else if (!state && this._status === WarpStatus.CONNECTED) {
            this._disconnect();
        }
    }

    _connect() {
        this._status = WarpStatus.CONNECTING;
        this._updateUI();
        this._executeCommand(['warp-cli', 'connect'], 'Connecting to WARP...');
    }

    _disconnect() {
        this._status = WarpStatus.DISCONNECTING;
        this._updateUI();
        this._executeCommand(['warp-cli', 'disconnect'], 'Disconnecting from WARP...');
    }

    _executeCommand(command, notificationText) {
        try {
            let proc = Gio.Subprocess.new(
                command,
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE
            );

            this._showNotification('WARP', notificationText);

            proc.communicate_utf8_async(null, null, (proc, res) => {
                try {
                    let [, stdout, stderr] = proc.communicate_utf8_finish(res);
                    
                    if (proc.get_successful()) {
                        this._showNotification('WARP', 'Command executed successfully');
                    } else {
                        this._showNotification('WARP Error', stderr || 'Command failed');
                    }
                    
                    // Update status after command
                    GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 1, () => {
                        this._updateStatus();
                        return GLib.SOURCE_REMOVE;
                    });
                } catch (e) {
                    log(`WARP Extension: Command error: ${e}`);
                }
            });
        } catch (e) {
            log(`WARP Extension: Failed to execute command: ${e}`);
            this._showNotification('WARP Error', `Failed to execute: ${e.message}`);
        }
    }

    _showNotification(title, message) {
        Main.notify(title, message);
    }

    destroy() {
        if (this._timeoutId) {
            GLib.Source.remove(this._timeoutId);
            this._timeoutId = null;
        }
        super.destroy();
    }
});

export default class WarpExtension extends Extension {
    enable() {
        log('WARP Extension: Enabling');
        extensionPath = this.path;
        this._indicator = new WarpIndicator();
        Main.panel.addToStatusArea('warp-indicator', this._indicator);
    }

    disable() {
        log('WARP Extension: Disabling');
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
    }
}
