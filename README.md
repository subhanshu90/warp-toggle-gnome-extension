# Cloudflare WARP Toggle - GNOME Extension

A beautiful GNOME Shell extension for controlling Cloudflare WARP VPN directly from your system tray.

## Features

- **Quick Toggle**: Connect/disconnect with a single click
- **Live Status**: Real-time connection status with visual indicators
- **Device Registration**: Register and manage your WARP device
- **Mode Switching**: Switch between WARP, DoH, WARP+DoH, and Proxy modes
- **Account Info**: View your account type and device ID
- **Automatic Updates**: Status refreshes every 5 seconds
- **Beautiful UI**: Clean, modern interface that matches GNOME's design

## Requirements

- GNOME Shell 45+ (tested on 49.3)
- Cloudflare WARP CLI (`warp-cli`)
- Fedora Linux (or any Linux distribution)

## Installation

The extension is already installed in:
```
~/.local/share/gnome-shell/extensions/warp-toggle@cloudflare/
```

To enable it:

1. Restart GNOME Shell:
   - On X11: Press `Alt+F2`, type `r`, press Enter
   - On Wayland: Log out and log back in

2. Enable the extension:
   ```bash
   gnome-extensions enable warp-toggle@cloudflare
   ```

Or use GNOME Extensions app to enable it.

## Usage

### Quick Actions
- Click the WARP icon in the system tray
- Use the toggle switch to connect/disconnect

### Registration
- **Register Device**: Creates a new WARP registration
- **Delete Registration**: Removes current device registration

### Mode Selection
Choose from:
- **WARP**: Full WARP VPN mode
- **DNS over HTTPS**: DNS-only protection
- **WARP + DoH**: Combined mode
- **Proxy**: Proxy mode

### Menu Options
- **Open Settings**: Quick access to settings (use `warp-cli settings --help`)
- **Refresh Status**: Manually update connection status

## Status Indicators

- 🟢 **Green Icon**: Connected
- ⚪ **Gray Icon**: Disconnected
- 🔄 **Animated**: Connecting/Disconnecting

## Troubleshooting

### Extension not showing?
```bash
# Check if extension is enabled
gnome-extensions list --enabled | grep warp

# View extension logs
journalctl -f -o cat /usr/bin/gnome-shell
```

### WARP CLI issues?
```bash
# Check warp-cli is installed
which warp-cli

# Check WARP service status
systemctl status warp-svc
```

### Reset extension
```bash
gnome-extensions disable warp-toggle@cloudflare
gnome-extensions enable warp-toggle@cloudflare
```

## Development

Extension structure:
- `extension.js` - Main extension logic
- `metadata.json` - Extension metadata
- `stylesheet.css` - Custom styles
- `README.md` - This file

## License

MIT License

## Credits

Created for Fedora Linux with GNOME Shell 49.3
Cloudflare WARP: https://1.1.1.1/
