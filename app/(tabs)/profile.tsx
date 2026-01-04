import { useState, useEffect } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAuth } from '@/contexts/AuthContext';
import {
  getUserProfile,
  updateUserProfile,
  updateUserPassword,
  getCompletionCountForRange,
  getCompletionDates,
  TimeRange,
} from '@/services/database';
import { pickImage, uploadProfilePicture } from '@/services/storage';
import { IconSymbol } from '@/components/ui/icon-symbol';

const TIME_RANGES: { label: string; value: TimeRange }[] = [
  { label: 'Today', value: 'today' },
  { label: '7 Days', value: '7days' },
  { label: '30 Days', value: '30days' },
  { label: '1 Year', value: '1year' },
  { label: 'All Time', value: 'max' },
];

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedTimeRange, setSelectedTimeRange] = useState<TimeRange>('today');
  const [completionCount, setCompletionCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [calendarView, setCalendarView] = useState<'month' | 'week'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [completionDates, setCompletionDates] = useState<Set<string>>(new Set());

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

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data, error } = await getUserProfile();
      if (data && !error) {
        setEmail(data.email);
        setProfilePictureUrl(data.profile_picture_url);
      } else if (error) {
        console.error('Error loading profile:', error);
        // Fallback to auth user email
        if (user?.email) {
          setEmail(user.email);
        }
      }
    } catch (err) {
      console.error('Error loading profile:', err);
      if (user?.email) {
        setEmail(user.email);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadCompletionCount = async () => {
    try {
      const { data, error } = await getCompletionCountForRange(selectedTimeRange);
      if (data !== null && !error) {
        setCompletionCount(data);
      } else if (error) {
        console.error('Error loading completion count:', error);
        setCompletionCount(0);
      }
    } catch (err) {
      console.error('Error loading completion count:', err);
      setCompletionCount(0);
    }
  };

  const loadCompletionDates = async () => {
    try {
      const { data, error } = await getCompletionDates();
      if (data && !error) {
        setCompletionDates(new Set(data));
      } else if (error) {
        console.error('Error loading completion dates:', error);
      }
    } catch (err) {
      console.error('Error loading completion dates:', err);
    }
  };

  useEffect(() => {
    loadProfile();
    loadCompletionCount();
    loadCompletionDates();
  }, []);

  useEffect(() => {
    loadCompletionCount();
  }, [selectedTimeRange]);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
      loadCompletionCount();
      loadCompletionDates();
    }, [selectedTimeRange])
  );

  const handlePickImage = async () => {
    const { uri, cancelled, permissionDenied } = await pickImage();

    // If the user has denied permission, guide them to Settings
    if (permissionDenied) {
      Alert.alert(
        'Permission Required',
        'To change your profile picture, please enable photo library access in Settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open Settings',
            onPress: () => {
              try {
                if (Platform.OS === 'ios') {
                  Linking.openURL('app-settings:');
                } else {
                  Linking.openSettings();
                }
              } catch (error) {
                console.error('Error opening settings:', error);
              }
            },
          },
        ]
      );
      return;
    }

    if (cancelled || !uri) {
      return;
    }

    setUploading(true);
    try {
      const { data: imageUrl, error } = await uploadProfilePicture(uri);
      if (error) {
        console.error('Upload error:', error);
        Alert.alert('Error', error.message || 'Failed to upload image.');
        return;
      }
      
      if (!imageUrl) {
        Alert.alert('Error', 'Failed to upload image. No URL returned.');
        return;
      }

      const { error: updateError } = await updateUserProfile({
        profile_picture_url: imageUrl,
      });
      
      if (updateError) {
        console.error('Update profile error:', updateError);
        Alert.alert('Error', updateError.message || 'Failed to update profile picture.');
        return;
      }

      setProfilePictureUrl(imageUrl);
      Alert.alert('Success', 'Profile picture updated successfully!');
    } catch (error: any) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', error?.message || 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateEmail = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Email cannot be empty.');
      return;
    }

    if (email === user?.email) {
      Alert.alert('Info', 'Email is the same as current email.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await updateUserProfile({ email });
      if (!error) {
        Alert.alert('Success', 'Email updated successfully!');
      } else {
        Alert.alert('Error', error.message || 'Failed to update email.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update email.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!newPassword.trim()) {
      Alert.alert('Error', 'New password cannot be empty.');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await updateUserPassword(newPassword);
      if (!error) {
        Alert.alert('Success', 'Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Error', error.message || 'Failed to update password.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
        },
      },
    ]);
  };

  // Calendar helper functions
  const formatDateKey = (date: Date): string => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const getDaysInMonth = (date: Date): Date[] => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: Date[] = [];

    // Add days from previous month to fill the first week
    const startDay = firstDay.getDay();
    for (let i = startDay - 1; i >= 0; i--) {
      days.push(new Date(year, month, -i));
    }

    // Add all days of current month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }

    // Add days from next month only to complete the last partial week (not a full week)
    const endDay = lastDay.getDay();
    const daysToAdd = endDay < 6 ? 6 - endDay : 0; // Only add if last day is not Saturday
    for (let day = 1; day <= daysToAdd; day++) {
      days.push(new Date(year, month + 1, day));
    }

    return days;
  };

  const getDaysInWeek = (date: Date): Date[] => {
    const days: Date[] = [];
    const dayOfWeek = date.getDay();
    const startDate = new Date(date);
    startDate.setDate(date.getDate() - dayOfWeek);

    for (let i = 0; i < 7; i++) {
      const day = new Date(startDate);
      day.setDate(startDate.getDate() + i);
      days.push(day);
    }

    return days;
  };

  const navigateCalendar = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (calendarView === 'month') {
      newDate.setMonth(currentDate.getMonth() + (direction === 'next' ? 1 : -1));
    } else {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 7 : -7));
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getMonthName = (date: Date): string => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const getWeekRange = (date: Date): string => {
    const days = getDaysInWeek(date);
    const start = days[0];
    const end = days[6];
    const startStr = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endStr = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return `${startStr} - ${endStr}`;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
        <ThemedView style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={tintColor} />
        </ThemedView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Profile Picture Section */}
        <ThemedView style={styles.section}>
          <ThemedView style={styles.profilePictureContainer}>
            <TouchableOpacity
              onPress={handlePickImage}
              disabled={uploading}
              style={styles.profilePictureButton}>
              {uploading ? (
                <ActivityIndicator size="large" color={tintColor} />
              ) : (
                <>
                  {profilePictureUrl ? (
                    <Image
                      source={{ uri: profilePictureUrl }}
                      style={styles.profilePicture}
                      contentFit="cover"
                    />
                  ) : (
                    <ThemedView
                      style={[styles.profilePicturePlaceholder, { backgroundColor: borderColor }]}>
                      <IconSymbol name="person.fill" size={60} color={textColor} />
                    </ThemedView>
                  )}
                  <ThemedView style={[styles.editIcon, { backgroundColor: tintColor }]}>
                    <IconSymbol name="camera.fill" size={20} color="#fff" />
                  </ThemedView>
                </>
              )}
            </TouchableOpacity>
            <ThemedText style={styles.profilePictureHint}>
              Tap to change profile picture
            </ThemedText>
          </ThemedView>
        </ThemedView>

        {/* Task Completion Stats Section */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Tasks Completed
          </ThemedText>
          <ThemedView style={[styles.statsContainer, { borderColor: borderColor }]}>
            <ThemedView style={styles.statsNumberContainer}>
              <ThemedText 
                type="title" 
                style={styles.statsNumber}
                numberOfLines={1}
                adjustsFontSizeToFit>
                {completionCount !== null ? completionCount.toString() : '...'}
              </ThemedText>
            </ThemedView>
            <ThemedView style={styles.timeRangeContainer}>
              {/* First row: 3 buttons */}
              <ThemedView style={styles.timeRangeRow}>
                {TIME_RANGES.slice(0, 3).map((range) => (
                  <TouchableOpacity
                    key={range.value}
                    style={[
                      styles.timeRangeButton,
                      {
                        backgroundColor:
                          selectedTimeRange === range.value ? tintColor : 'transparent',
                        borderColor: selectedTimeRange === range.value ? tintColor : borderColor,
                      },
                    ]}
                    onPress={() => setSelectedTimeRange(range.value)}>
                    <ThemedText
                      style={[
                        styles.timeRangeButtonText,
                        {
                          color:
                            selectedTimeRange === range.value
                              ? '#fff'
                              : textColor,
                          fontWeight: selectedTimeRange === range.value ? '600' : '400',
                        },
                      ]}>
                      {range.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ThemedView>
              {/* Second row: 2 buttons */}
              <ThemedView style={styles.timeRangeRow}>
                {TIME_RANGES.slice(3, 5).map((range) => (
                  <TouchableOpacity
                    key={range.value}
                    style={[
                      styles.timeRangeButton,
                      {
                        backgroundColor:
                          selectedTimeRange === range.value ? tintColor : 'transparent',
                        borderColor: selectedTimeRange === range.value ? tintColor : borderColor,
                      },
                    ]}
                    onPress={() => setSelectedTimeRange(range.value)}>
                    <ThemedText
                      style={[
                        styles.timeRangeButtonText,
                        {
                          color:
                            selectedTimeRange === range.value
                              ? '#fff'
                              : textColor,
                          fontWeight: selectedTimeRange === range.value ? '600' : '400',
                        },
                      ]}>
                      {range.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </ThemedView>
            </ThemedView>
          </ThemedView>
        </ThemedView>

        {/* Streak Calendar Section */}
        <ThemedView style={styles.section}>
          <ThemedView style={styles.calendarHeader}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Streak Calendar
            </ThemedText>
            <ThemedView style={styles.calendarViewToggle}>
              <TouchableOpacity
                style={[
                  styles.viewToggleButton,
                  {
                    backgroundColor: calendarView === 'week' ? tintColor : 'transparent',
                    borderColor: calendarView === 'week' ? tintColor : borderColor,
                  },
                ]}
                onPress={() => setCalendarView('week')}>
                <ThemedText
                  style={[
                    styles.viewToggleText,
                    {
                      color: calendarView === 'week' ? '#fff' : textColor,
                      fontWeight: calendarView === 'week' ? '600' : '400',
                    },
                  ]}>
                  Week
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.viewToggleButton,
                  {
                    backgroundColor: calendarView === 'month' ? tintColor : 'transparent',
                    borderColor: calendarView === 'month' ? tintColor : borderColor,
                  },
                ]}
                onPress={() => setCalendarView('month')}>
                <ThemedText
                  style={[
                    styles.viewToggleText,
                    {
                      color: calendarView === 'month' ? '#fff' : textColor,
                      fontWeight: calendarView === 'month' ? '600' : '400',
                    },
                  ]}>
                  Month
                </ThemedText>
              </TouchableOpacity>
            </ThemedView>
          </ThemedView>

          <ThemedView style={[styles.calendarContainer, { borderColor: borderColor }]}>
            {/* Calendar Navigation */}
            <ThemedView style={styles.calendarNav}>
              <TouchableOpacity
                onPress={() => navigateCalendar('prev')}
                style={styles.navButton}>
                <IconSymbol name="chevron.left" size={24} color={textColor} />
              </TouchableOpacity>
              <TouchableOpacity onPress={goToToday} style={styles.calendarTitleButton}>
                <ThemedText style={styles.calendarTitle}>
                  {calendarView === 'month'
                    ? getMonthName(currentDate)
                    : getWeekRange(currentDate)}
                </ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigateCalendar('next')}
                style={styles.navButton}>
                <IconSymbol name="chevron.right" size={24} color={textColor} />
              </TouchableOpacity>
            </ThemedView>

            {/* Calendar Days */}
            <ThemedView style={styles.calendarGrid}>
              {/* Day headers */}
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <ThemedView key={day} style={styles.dayHeader}>
                  <ThemedText style={[styles.dayHeaderText, { opacity: 0.6 }]}>
                    {day}
                  </ThemedText>
                </ThemedView>
              ))}

              {/* Calendar days */}
              {(calendarView === 'month' ? getDaysInMonth(currentDate) : getDaysInWeek(currentDate)).map(
                (day, index) => {
                  const dateKey = formatDateKey(day);
                  const isCurrentMonth =
                    calendarView === 'month'
                      ? day.getMonth() === currentDate.getMonth()
                      : true;
                  const isToday = formatDateKey(new Date()) === dateKey;
                  const isCompleted = completionDates.has(dateKey);

                  return (
                    <TouchableOpacity
                      key={`${day.getTime()}-${index}`}
                      style={[
                        styles.calendarDay,
                        {
                          backgroundColor: isCompleted
                            ? tintColor
                            : isToday
                              ? borderColor
                              : 'transparent',
                          opacity: isCurrentMonth ? 1 : 0.3,
                          borderWidth: isToday ? 2 : 0,
                          borderColor: isToday ? tintColor : 'transparent',
                        },
                      ]}>
                      <ThemedText
                        style={[
                          styles.calendarDayText,
                          {
                            color: isCompleted ? '#fff' : textColor,
                            fontWeight: isToday ? '600' : '400',
                          },
                        ]}>
                        {day.getDate()}
                      </ThemedText>
                    </TouchableOpacity>
                  );
                }
              )}
            </ThemedView>
          </ThemedView>
        </ThemedView>

        {/* Email Section */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Change Email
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
            placeholder="Email"
            placeholderTextColor={placeholderColor}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!saving}
          />
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: tintColor }]}
            onPress={handleUpdateEmail}
            disabled={saving}>
            <ThemedText style={styles.saveButtonText}>
              {saving ? 'Saving...' : 'Update Email'}
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        {/* Password Section */}
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Change Password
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
            placeholder="New Password"
            placeholderTextColor={placeholderColor}
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            editable={!saving}
          />
          <TextInput
            style={[
              styles.textInput,
              {
                backgroundColor: inputBackground,
                borderColor: borderColor,
                color: textColor,
                marginTop: 12,
              },
            ]}
            placeholder="Confirm New Password"
            placeholderTextColor={placeholderColor}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            editable={!saving}
          />
          <TouchableOpacity
            style={[styles.saveButton, { backgroundColor: tintColor }]}
            onPress={handleUpdatePassword}
            disabled={saving}>
            <ThemedText style={styles.saveButtonText}>
              {saving ? 'Saving...' : 'Update Password'}
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>

        {/* Sign Out Button */}
        <ThemedView style={styles.section}>
          <TouchableOpacity
            style={[styles.signOutButton, { borderColor: borderColor }]}
            onPress={handleSignOut}>
            <ThemedText style={[styles.signOutText, { color: '#ff3b30' }]}>
              Sign Out
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    marginBottom: 12,
    fontSize: 18,
  },
  profilePictureContainer: {
    alignItems: 'center',
  },
  profilePictureButton: {
    position: 'relative',
    marginBottom: 12,
  },
  profilePicture: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  profilePicturePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  profilePictureHint: {
    fontSize: 14,
    opacity: 0.7,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  saveButton: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  statsContainer: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  statsNumberContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    paddingTop: 4,
    paddingBottom: 4,
    minHeight: 80,
    width: '100%',
  },
  statsNumber: {
    fontSize: 64,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 72,
    minWidth: 60,
    includeFontPadding: false,
  },
  timeRangeContainer: {
    gap: 8,
  },
  timeRangeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  timeRangeButton: {
    borderWidth: 2,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    flex: 1,
    maxWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeRangeButtonText: {
    fontSize: 13,
    textAlign: 'center',
  },
  signOutButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  calendarViewToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  viewToggleButton: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  viewToggleText: {
    fontSize: 14,
  },
  calendarContainer: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  calendarNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  navButton: {
    padding: 8,
  },
  calendarTitleButton: {
    flex: 1,
    alignItems: 'center',
  },
  calendarTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayHeader: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: 8,
  },
  dayHeaderText: {
    fontSize: 12,
    fontWeight: '600',
  },
  calendarDay: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    marginBottom: 4,
  },
  calendarDayText: {
    fontSize: 14,
  },
});
