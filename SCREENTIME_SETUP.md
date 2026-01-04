# Screen Time API Setup Guide

This guide explains how to set up and use the Screen Time API (FamilyControls) for Lock-In Mode.

## Prerequisites

1. **iOS 15+ Device**: Screen Time API requires iOS 15 or later
2. **Development Build**: This feature requires a custom development build (not Expo Go)
3. **Physical Device**: Screen Time API may not work correctly on simulators
4. **Apple Developer Account**: Required for building and testing

## Setup Steps

### 1. Install Dependencies

The required packages are already installed:
- `react-native-device-activity` - Provides Screen Time API access
- `@expo/config-plugins` - For Expo config plugins

### 2. Configure App

The app.json has been configured with:
- FamilyControls entitlement plugin
- iOS bundle identifier
- Info.plist permissions

### 3. Create Development Build

Since Screen Time API requires native modules, you need to create a development build:

```bash
# Prebuild native projects
npx expo prebuild

# Build for iOS (requires Xcode)
npx expo run:ios

# Or build for Android
npx expo run:android
```

### 4. Configure Xcode Project

After running `expo prebuild`, open the iOS project in Xcode:

1. Open `ios/10M_antiprocrastination_app.xcworkspace` in Xcode
2. Select your project in the navigator
3. Go to "Signing & Capabilities" tab
4. Click "+ Capability"
5. Add "Family Controls" capability
6. Ensure your Apple Developer team is selected

### 5. Test on Physical Device

Screen Time API requires a physical iOS device:
- Connect your iPhone/iPad
- Select it as the build target in Xcode
- Build and run the app

## How It Works

### Permission Flow

1. When user enables Lock-In Mode, they see a disclaimer
2. After accepting, the app requests Screen Time permission
3. iOS shows a system permission dialog
4. User must grant permission in Settings > Screen Time

### App Selection

1. After permission is granted, the system app picker appears
2. User selects which social media and game apps to block
3. Selected apps are stored and blocked

### Blocking Mechanism

- Apps are blocked using iOS's native Screen Time API
- Blocked apps cannot be opened until blocking is disabled
- Blocking persists until:
  - User completes task and uploads proof, OR
  - User manually disables Lock-In Mode

## App Categories

### Social Media Apps (Blocked)
- Instagram
- Facebook
- Snapchat
- TikTok

### Apps NOT Blocked
- Messages
- Phone
- Other essential communication apps

### Game Apps (Blocked)
- All games selected by user

## Troubleshooting

### Permission Denied
- Go to Settings > Screen Time
- Find your app in the list
- Ensure permission is granted

### Apps Not Blocking
- Verify permission is granted
- Check that apps were selected during setup
- Try disabling and re-enabling Lock-In Mode

### Build Errors
- Ensure you have Xcode installed
- Verify Apple Developer account is configured
- Check that Family Controls capability is added

## Limitations

1. **iOS Only**: Screen Time API is iOS-only (no Android equivalent)
2. **User Control**: Users can revoke permission at any time
3. **System Picker**: App selection uses iOS system UI (cannot be customized)
4. **Token Changes**: iOS may occasionally change app tokens

## Next Steps

1. Build the development client
2. Test on a physical iOS device
3. Verify permission flow works
4. Test app blocking functionality
5. Integrate with task completion flow

## Additional Resources

- [Apple Screen Time API Documentation](https://developer.apple.com/documentation/screentimeapi)
- [react-native-device-activity GitHub](https://github.com/kingstinct/react-native-device-activity)
- [Expo Development Builds](https://docs.expo.dev/develop/development-builds/introduction/)


