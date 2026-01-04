import { useState, useEffect } from 'react';
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Switch,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/AuthContext';
// V2: Screen Time API - Commented out for v1 release
// import { initializeLockInMode, stopAppBlocking } from '@/services/screentime';

const LOCK_IN_INTEREST_KEY = 'lockInInterestLastClick';
const ONE_HOUR_MS = 60 * 60 * 1000; // 1 hour in milliseconds

type TimeOption = 5 | 10 | 15;

// Very simple client-side content filter for inappropriate tasks
const INAPPROPRIATE_KEYWORDS = [
  'kill',
  'murder',
  'suicide',
  'self-harm',
  'self harm',
  'die',
  'bomb',
  'shoot',
  'stab',
  'terror',
  'rape',
  'porn',
  'sex',
  'nazi',
  'hate crime',
  'gun',
  'weapon',
  'fuck',
  'shit',
  'bitch',
  'slur',
];

const isInappropriateTask = (text: string) => {
  const lower = text.toLowerCase();
  return INAPPROPRIATE_KEYWORDS.some((word) => lower.includes(word));
};

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [taskDescription, setTaskDescription] = useState('');
  const [selectedTime, setSelectedTime] = useState<TimeOption>(10);
  const [lockInMode, setLockInMode] = useState(false);
  const [canClickInterested, setCanClickInterested] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);

  useEffect(() => {
    checkInterestedButtonStatus();
  }, []);

  // Refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      checkInterestedButtonStatus();
    }, [])
  );

  // Update countdown timer every minute
  useEffect(() => {
    if (timeRemaining !== null && timeRemaining > 0) {
      const interval = setInterval(() => {
        checkInterestedButtonStatus();
      }, 60000); // Check every minute

      return () => clearInterval(interval);
    }
  }, [timeRemaining]);

  const checkInterestedButtonStatus = async () => {
    try {
      const lastClickStr = await AsyncStorage.getItem(LOCK_IN_INTEREST_KEY);
      if (!lastClickStr) {
        setCanClickInterested(true);
        setTimeRemaining(null);
        return;
      }

      const lastClickTime = parseInt(lastClickStr, 10);
      const now = Date.now();
      const timeSinceLastClick = now - lastClickTime;
      const timeUntilNextClick = ONE_HOUR_MS - timeSinceLastClick;

      if (timeUntilNextClick <= 0) {
        setCanClickInterested(true);
        setTimeRemaining(null);
      } else {
        setCanClickInterested(false);
        const minutesRemaining = Math.ceil(timeUntilNextClick / (60 * 1000));
        setTimeRemaining(minutesRemaining);
      }
    } catch (error) {
      console.error('Error checking interested button status:', error);
      setCanClickInterested(true);
      setTimeRemaining(null);
    }
  };

  const handleInterestedClick = async () => {
    if (!canClickInterested) {
      const minutes = timeRemaining || 0;
      Alert.alert(
        'Already Expressed Interest',
        `You've already expressed interest in Lock-In Mode. You can click again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`,
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      // Save the current timestamp
      await AsyncStorage.setItem(LOCK_IN_INTEREST_KEY, Date.now().toString());
      setCanClickInterested(false);
      setTimeRemaining(60); // Set to 60 minutes

      Alert.alert(
        'Thank You!',
        "We've noted your interest in Lock-In Mode. We'll notify you when it's available!",
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Error saving interested click:', error);
      Alert.alert('Error', 'Failed to save your interest. Please try again.', [
        { text: 'OK' },
      ]);
    }
  };



  // V2: Screen Time API - Commented out for v1 release
  // const handleLockInToggle = async (value: boolean) => {
  //   if (value && !lockInMode) {
  //     // Show disclaimer when turning ON (only if currently off)
  //     Alert.alert(
  //       'Lock-In Mode Disclaimer',
  //       'By enabling Lock-In Mode, you agree that:\n\n' +
  //       '• Social media apps (excluding Messages and the Phone app) will be blocked\n' +
  //       '• Game apps will be blocked\n' +
  //       '• Apps will remain blocked until you upload photographic proof of task completion\n\n' +
  //       'Do you want to proceed?',
  //       [
  //         {
  //           text: 'Cancel',
  //           style: 'cancel',
  //           onPress: () => {
  //             // Switch will remain off since we don't update state
  //           },
  //         },
  //         {
  //           text: 'I Accept',
  //           style: 'default',
  //           onPress: async () => {
  //             // Initialize Screen Time blocking
  //             const result = await initializeLockInMode();
  //             
  //             if (result.success) {
  //               setLockInMode(true);
  //               Alert.alert('Success', 'Lock-In Mode activated! Selected apps will be blocked until you complete your task.');
  //             } else {
  //               Alert.alert(
  //                 'Lock-In Mode Failed',
  //                 result.message || 'Failed to activate Lock-In Mode. Please try again.',
  //                 [{ text: 'OK' }]
  //               );
  //             }
  //           },
  //         },
  //       ]
  //     );
  //     // Don't update state immediately - wait for user confirmation
  //     return;
  //   } else if (!value && lockInMode) {
  //     // Stop blocking when turning off
  //     try {
  //       await stopAppBlocking();
  //       setLockInMode(false);
  //       Alert.alert('Lock-In Mode Disabled', 'App blocking has been turned off.');
  //     } catch (error) {
  //       console.error('Error stopping app blocking:', error);
  //       // Still turn off the toggle even if stopping fails
  //       setLockInMode(false);
  //     }
  //   }
  // };

  const backgroundColor = useThemeColor({}, 'background');
  const inputBackground = useThemeColor({}, 'inputBackground');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');
  const borderColor = useThemeColor(
    { light: '#E5E5E5', dark: '#2D2D2D' },
    'icon'
  );
  const placeholderColor = useThemeColor(
    { light: '#999', dark: '#8E8E93' },
    'icon'
  );

  const handleGenerateStep = () => {
    const trimmed = taskDescription.trim();

    if (!trimmed) {
      Alert.alert('Task Required', 'Please enter a task description.');
      return;
    }

    // Basic safety filter for harmful or inappropriate tasks
    if (isInappropriateTask(trimmed)) {
      Alert.alert(
        'Choose a Different Task',
        "For your safety and well-being, please choose a task that's safe, respectful, and non-harmful."
      );
      return;
    }

    // Navigate to first-step screen with task details
    router.push({
      pathname: '/first-step',
      params: {
        task: trimmed,
        time: selectedTime.toString(),
        lockInMode: lockInMode ? 'true' : 'false',
      },
    });
  };

  const timeOptions: TimeOption[] = [5, 10, 15];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Header */}
          <ThemedView style={styles.header}>
            <ThemedView style={styles.headerTop}>
              <ThemedView style={styles.headerContent}>
                <ThemedText type="title" style={styles.title}>
                  Start Your Task
                </ThemedText>
                <ThemedText style={styles.subtitle}>
                  Tell us what you need to do, and we'll give you one small step to begin.
                </ThemedText>
              </ThemedView>
            </ThemedView>

            {/* Quote Section */}
            <ThemedView style={[styles.quoteContainer, { borderColor: borderColor }]}>
              <ThemedText style={styles.quoteText}>
                "The beginning is the most important part of the work."
              </ThemedText>
              <ThemedText style={styles.quoteAuthor}>– Plato</ThemedText>
            </ThemedView>
          </ThemedView>

          {/* Task Input Section */}
          <ThemedView style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              What do you need to do?
            </ThemedText>
            <TextInput
              style={[
                styles.textInput,
                {
                  backgroundColor: inputBackground,
                  borderColor: borderColor,
                  color: textColor,
                },
              ]}
              placeholder="e.g., Write a report, Clean my room, Study for exam..."
              placeholderTextColor={placeholderColor}
              value={taskDescription}
              onChangeText={setTaskDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </ThemedView>

          {/* Time Selection Section */}
          <ThemedView style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              How much time do you have?
            </ThemedText>
            <ThemedView style={styles.timeContainer}>
              {timeOptions.map((time) => (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeButton,
                    {
                      backgroundColor:
                        selectedTime === time ? tintColor : 'transparent',
                      borderColor: selectedTime === time ? tintColor : borderColor,
                    },
                  ]}
                  onPress={() => setSelectedTime(time)}>
                  <ThemedText
                    style={[
                      styles.timeButtonText,
                      {
                        color:
                          selectedTime === time
                            ? '#fff'
                            : textColor,
                        fontWeight: selectedTime === time ? '600' : '400',
                      },
                    ]}>
                    {time} min
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </ThemedView>
          </ThemedView>

          {/* Lock-In Mode Section */}
          <ThemedView style={styles.section}>
            <ThemedView
              style={[
                styles.lockInContainer,
                { borderColor: borderColor, borderWidth: 1 },
              ]}>
              <ThemedView style={styles.lockInTextContainer}>
                <ThemedView style={styles.lockInTitleContainer}>
                  <ThemedText type="subtitle" style={styles.lockInTitle}>
                    Lock-In Mode
                  </ThemedText>
                  <ThemedView style={[styles.betaBadge, { backgroundColor: tintColor }]}>
                    <ThemedText style={styles.betaBadgeText}>Coming Soon</ThemedText>
                  </ThemedView>
                </ThemedView>
                <ThemedText style={styles.lockInDescription}>
                  Block distracting apps until you complete your task
                </ThemedText>
              </ThemedView>
              {/* Toggle commented out for v1 - will be enabled in v2 */}
              {/* <Switch
                value={lockInMode}
                onValueChange={handleLockInToggle}
                trackColor={{ false: borderColor, true: tintColor }}
                thumbColor="#fff"
              /> */}
              <TouchableOpacity
                style={[
                  styles.interestedButton,
                  {
                    backgroundColor: canClickInterested ? tintColor : borderColor,
                    opacity: canClickInterested ? 1 : 0.6,
                  },
                ]}
                onPress={handleInterestedClick}
                disabled={!canClickInterested}
                activeOpacity={0.8}>
                <ThemedText
                  style={[
                    styles.interestedButtonText,
                    {
                      color: canClickInterested ? '#fff' : textColor,
                    },
                  ]}>
                  {canClickInterested
                    ? "I'm Interested"
                    : timeRemaining !== null
                      ? `Try again in ${timeRemaining} min`
                      : "I'm Interested"}
                </ThemedText>
              </TouchableOpacity>
            </ThemedView>
          </ThemedView>

          {/* Generate Button */}
          <TouchableOpacity
            style={[styles.generateButton, { backgroundColor: tintColor }]}
            onPress={handleGenerateStep}
            activeOpacity={0.8}>
            <ThemedText style={styles.generateButtonText}>
              Generate First Step
            </ThemedText>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerContent: {
    flex: 1,
    marginRight: 16,
  },
  logoutButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    lineHeight: 22,
  },
  quoteContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 0,
    marginBottom: 0,
    borderWidth: 2,
    borderRadius: 16,
    borderStyle: 'dashed',
  },
  quoteText: {
    fontSize: 18,
    fontStyle: 'normal',
    fontFamily: Platform.select({
      ios: 'Baskerville',
      android: 'serif',
      default: 'serif',
    }),
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 8,
    opacity: 0.8,
    fontWeight: '400',
    letterSpacing: 0,
  },
  quoteAuthor: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.75,
    fontWeight: '600',
    fontStyle: 'italic',
    fontFamily: Platform.select({
      ios: 'Baskerville',
      android: 'serif',
      default: 'serif',
    }),
    letterSpacing: 1,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 18,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 100,
    maxHeight: 150,
  },
  timeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  timeButton: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeButtonText: {
    fontSize: 16,
  },
  lockInContainer: {
    padding: 16,
    borderRadius: 12,
  },
  lockInTextContainer: {
    marginBottom: 16,
  },
  lockInTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  lockInTitle: {
    fontSize: 18,
  },
  betaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  betaBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  lockInDescription: {
    fontSize: 14,
    opacity: 0.7,
    lineHeight: 20,
  },
  interestedButton: {
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  interestedButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  generateButton: {
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  generateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
