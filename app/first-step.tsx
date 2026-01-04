import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useLayoutEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { generateFirstStep, generateNextStep } from '@/services/deepseek';
import { createTask, createTaskCompletion } from '@/services/database';
// V2: Screen Time API - Commented out for v1 release
// import { stopAppBlocking } from '@/services/screentime';
import { Alert } from 'react-native';

export default function FirstStepScreen() {
  const params = useLocalSearchParams<{
    task: string;
    time: string;
    lockInMode?: string;
  }>();
  const router = useRouter();
  const navigation = useNavigation();

  const [currentStep, setCurrentStep] = useState<string>('');
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [isTaskComplete, setIsTaskComplete] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingNextStep, setLoadingNextStep] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false); // Track if we're in the completion flow

  // Always disable swipe-to-dismiss gesture and back button
  // Users must use the "Mark as Complete" button to exit
  useLayoutEffect(() => {
    navigation.setOptions({
      gestureEnabled: false, // Never allow swipe-to-dismiss
      headerBackVisible: false, // Never show back button
    });
  }, [navigation]);

  // Prevent all navigation attempts - users must use the complete button
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      // Allow navigation only if we're completing the task
      if (!isCompleting) {
        // Prevent navigation - users must use the complete button
        e.preventDefault();
        Alert.alert(
          'Complete Task First',
          'Please use the "Mark as Complete" button to finish your task.',
          [{ text: 'OK' }]
        );
      }
    });

    return unsubscribe;
  }, [navigation, isCompleting]);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');
  const borderColor = useThemeColor(
    { light: '#E5E5E5', dark: '#2D2D2D' },
    'icon'
  );
  const errorColor = useThemeColor({}, 'error');
  const successColor = useThemeColor({}, 'success');

  useEffect(() => {
    const fetchFirstStep = async () => {
      try {
        setLoading(true);
        setError(null);
        setIsTaskComplete(false);
        setCompletedSteps([]);
        const task = params.task || '';
        const time = parseInt(params.time || '10', 10);

        if (!task) {
          setError('No task provided');
          setLoading(false);
          return;
        }

        // Generate first step
        const step = await generateFirstStep(task, time);
        setCurrentStep(step);

        // Save task to database
        const { data: taskData, error: taskError } = await createTask(task, time, step);
        if (taskError) {
          console.error('Error saving task:', taskError);
          // Don't fail the whole flow if saving fails
        } else if (taskData) {
          setTaskId(taskData.id);
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to generate first step. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFirstStep();
  }, [params.task, params.time]);

  const handleNextStep = async () => {
    if (!currentStep || isTaskComplete) return;
    
    try {
      setLoadingNextStep(true);
      setError(null);
      
      // Add current step to completed steps
      const newCompletedSteps = [...completedSteps, currentStep];
      setCompletedSteps(newCompletedSteps);
      
      // Generate next step
      const task = params.task || '';
      const time = parseInt(params.time || '10', 10);
      const result = await generateNextStep(task, time, newCompletedSteps);
      
      if (result.isComplete) {
        setIsTaskComplete(true);
        setCurrentStep(result.step);
      } else {
        setCurrentStep(result.step);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to generate next step. Please try again.'
      );
      // Revert the completed steps if generation failed
      setCompletedSteps(completedSteps);
    } finally {
      setLoadingNextStep(false);
    }
  };

  const handleComplete = async () => {
    if (!taskId) {
      Alert.alert('Error', 'Task ID not found. Unable to mark as complete.');
      return;
    }

    Alert.alert(
      'Mark as Complete?',
      'Are you sure you want to mark this task as complete?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Complete',
          style: 'default',
          onPress: async () => {
            try {
              setIsCompleting(true); // Allow navigation after completion
              
              // Create task completion record with verified status
              const { error: completionError } = await createTaskCompletion(
                taskId,
                'verified' // Mark as verified when user confirms completion
              );

              if (completionError) {
                setIsCompleting(false); // Reset if error
                Alert.alert('Error', 'Failed to mark task as complete. Please try again.');
                console.error('Error creating completion:', completionError);
                return;
              }

              // V2: Screen Time API - Commented out for v1 release
              // Stop app blocking if Lock-In Mode was enabled
              // const wasLockInEnabled = params.lockInMode === 'true';
              // if (wasLockInEnabled) {
              //   try {
              //     await stopAppBlocking();
              //   } catch (error) {
              //     console.error('Error stopping app blocking:', error);
              //     // Continue even if stopping blocking fails
              //   }
              // }

              // Navigate back to home
              Alert.alert('Success', 'Task marked as complete!', [
                {
                  text: 'OK',
                  onPress: () => router.back(),
                },
              ]);
            } catch (err) {
              setIsCompleting(false); // Reset if error
              Alert.alert('Error', 'Failed to mark task as complete. Please try again.');
              console.error('Error completing task:', err);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Header */}
        <ThemedView style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            {completedSteps.length === 0 ? 'Your First Step' : `Step ${completedSteps.length + 1}`}
          </ThemedText>
          <ThemedText style={styles.taskLabel}>
            Task: {params.task}
          </ThemedText>
          <ThemedText style={styles.timeLabel}>
            Time: {params.time} minutes
          </ThemedText>
        </ThemedView>

        {/* Loading State */}
        {loading && (
          <ThemedView style={styles.centerContainer}>
            <ActivityIndicator size="large" color={tintColor} />
            <ThemedText style={styles.loadingText}>
              Generating your first step...
            </ThemedText>
          </ThemedView>
        )}

        {/* Error State */}
        {error && !loading && (
          <ThemedView
            style={[
              styles.errorContainer,
              { backgroundColor: backgroundColor, borderColor: errorColor },
            ]}>
            <ThemedText style={[styles.errorText, { color: errorColor }]}>
              {error}
            </ThemedText>
            <TouchableOpacity
              style={[styles.retryButton, { borderColor: errorColor }]}
              onPress={() => {
                setError(null);
                setLoading(true);
                setIsTaskComplete(false);
                setCompletedSteps([]);
                const fetchFirstStep = async () => {
                  try {
                    const task = params.task || '';
                    const time = parseInt(params.time || '10', 10);
                    const step = await generateFirstStep(task, time);
                    setCurrentStep(step);
                    setLoading(false);
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : 'Failed to generate first step. Please try again.'
                    );
                    setLoading(false);
                  }
                };
                fetchFirstStep();
              }}>
              <ThemedText style={[styles.retryButtonText, { color: errorColor }]}>
                Retry
              </ThemedText>
            </TouchableOpacity>
          </ThemedView>
        )}

        {/* Completed Steps Display */}
        {completedSteps.length > 0 && (
          <ThemedView style={styles.completedStepsContainer}>
            <ThemedText style={styles.completedStepsTitle}>
              Completed Steps ({completedSteps.length})
            </ThemedText>
            {completedSteps.map((step, index) => (
              <ThemedView
                key={index}
                style={[
                  styles.completedStepCard,
                  {
                    backgroundColor: backgroundColor,
                    borderColor: borderColor,
                  },
                ]}>
                <ThemedText style={styles.completedStepNumber}>
                  Step {index + 1}
                </ThemedText>
                <ThemedText style={styles.completedStepText}>{step}</ThemedText>
              </ThemedView>
            ))}
          </ThemedView>
        )}

        {/* Current Step Display */}
        {!loading && !error && currentStep && (
          <ThemedView style={styles.stepContainer}>
            <ThemedText style={styles.currentStepTitle}>
              {isTaskComplete 
                ? 'Task Complete!' 
                : completedSteps.length === 0 
                  ? 'Your First Step' 
                  : `Step ${completedSteps.length + 1}`}
            </ThemedText>
            <ThemedView
              style={[
                styles.stepCard,
                {
                  backgroundColor: backgroundColor,
                  borderColor: isTaskComplete ? successColor : tintColor,
                  borderWidth: 2,
                },
              ]}>
              <ThemedText style={styles.stepText}>{currentStep}</ThemedText>
            </ThemedView>

            {isTaskComplete ? (
              <ThemedView style={styles.completionContainer}>
                <ThemedText style={[styles.completionMessage, { color: successColor }]}>
                  🎉 Great job! Your task is complete.
                </ThemedText>
                <TouchableOpacity
                  style={[
                    styles.completeButton,
                    {
                      backgroundColor: tintColor,
                      borderColor: tintColor,
                      marginTop: 16,
                    },
                  ]}
                  onPress={handleComplete}
                  activeOpacity={0.8}>
                  <ThemedText style={[styles.completeButtonText, { color: '#fff' }]}>
                    Mark as Complete
                  </ThemedText>
                </TouchableOpacity>
              </ThemedView>
            ) : (
              <ThemedView style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[
                    styles.nextStepButton,
                    { 
                      backgroundColor: tintColor,
                      opacity: loadingNextStep ? 0.6 : 1,
                    },
                  ]}
                  onPress={handleNextStep}
                  disabled={loadingNextStep}
                  activeOpacity={0.8}>
                  {loadingNextStep ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <ThemedText style={styles.nextStepButtonText}>
                      Next Step
                    </ThemedText>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.completeButton,
                    {
                      borderColor: tintColor,
                      opacity: loadingNextStep ? 0.6 : 1,
                    },
                  ]}
                  onPress={handleComplete}
                  disabled={loadingNextStep}
                  activeOpacity={0.8}>
                  <ThemedText style={[styles.completeButtonText, { color: tintColor }]}>
                    Complete
                  </ThemedText>
                </TouchableOpacity>
              </ThemedView>
            )}
          </ThemedView>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    marginBottom: 12,
  },
  taskLabel: {
    fontSize: 16,
    opacity: 0.8,
    marginBottom: 4,
  },
  timeLabel: {
    fontSize: 14,
    opacity: 0.6,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    opacity: 0.7,
  },
  errorContainer: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  errorText: {
    fontSize: 16,
    marginBottom: 12,
  },
  retryButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  stepContainer: {
    marginTop: 20,
  },
  stepCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  stepText: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '500',
  },
  completedStepsContainer: {
    marginBottom: 24,
  },
  completedStepsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    opacity: 0.8,
  },
  completedStepCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    opacity: 0.7,
  },
  completedStepNumber: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.6,
    marginBottom: 4,
  },
  completedStepText: {
    fontSize: 14,
    lineHeight: 20,
  },
  currentStepTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  nextStepButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  nextStepButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  completeButton: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  completeButtonText: {
    fontSize: 18,
    fontWeight: '600',
  },
  completionContainer: {
    alignItems: 'center',
  },
  completionMessage: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});

