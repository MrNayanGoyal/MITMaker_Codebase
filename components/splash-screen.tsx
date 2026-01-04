import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, AppState, AppStateStatus } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import AsyncStorage from '@react-native-async-storage/async-storage';

const LAST_ACTIVE_KEY = '@app_last_active';
const COLD_START_THRESHOLD = 5000; // 5 seconds - if app was inactive for more than this, treat as cold start

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [showSplash, setShowSplash] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const appStateRef = useRef(AppState.currentState);

  // Load video from assets
  const player = useVideoPlayer(
    require('@/assets/10M_Splash.mp4'),
    (player) => {
      player.loop = false;
      player.muted = false;
    }
  );

  useEffect(() => {
    // Check if this is a cold start
    const checkColdStart = async () => {
      try {
        const lastActiveStr = await AsyncStorage.getItem(LAST_ACTIVE_KEY);
        const now = Date.now();
        
        if (!lastActiveStr) {
          // No timestamp found - this is definitely a cold start
          setShowSplash(true);
          player.play();
        } else {
          const lastActive = parseInt(lastActiveStr, 10);
          const timeSinceLastActive = now - lastActive;
          
          // If app was inactive for more than threshold, treat as cold start
          if (timeSinceLastActive > COLD_START_THRESHOLD) {
            setShowSplash(true);
            player.play();
          } else {
            // App was recently active, skip splash
            setShowSplash(false);
            onFinish();
          }
        }
        
        // Update last active timestamp
        await AsyncStorage.setItem(LAST_ACTIVE_KEY, now.toString());
      } catch (error) {
        console.error('Error checking app state:', error);
        // On error, show splash to be safe
        setShowSplash(true);
        player.play();
        await AsyncStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
      } finally {
        setIsChecking(false);
      }
    };

    checkColdStart();
  }, [onFinish, player]);

  useEffect(() => {
    if (!showSplash || isChecking) return;

    // Listen for video end
    const subscription = player.addListener('playToEnd', () => {
      setShowSplash(false);
      onFinish();
    });

    // Also listen for status changes to handle errors
    const statusSubscription = player.addListener('statusChange', (status) => {
      if (status.status === 'error') {
        console.error('Video playback error, finishing splash');
        setShowSplash(false);
        onFinish();
      }
    });

    return () => {
      subscription.remove();
      statusSubscription.remove();
    };
  }, [player, showSplash, onFinish, isChecking]);

  // Listen for app state changes to update last active timestamp
  useEffect(() => {
    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (
        appStateRef.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App has come to the foreground - update timestamp
        await AsyncStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
      } else if (
        appStateRef.current === 'active' &&
        nextAppState.match(/inactive|background/)
      ) {
        // App has gone to the background - update timestamp
        await AsyncStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
      }
      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, []);

  if (isChecking || !showSplash) {
    return null;
  }

  return (
    <View style={styles.container}>
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
        fullscreenOptions={{ enterFullscreenButton: false, exitFullscreenButton: false }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000',
    zIndex: 9999,
  },
  video: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});

