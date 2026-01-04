import { supabase } from '@/lib/supabase';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { decode as atob } from 'base-64';

/**
 * Upload profile picture to Supabase Storage
 */
export async function uploadProfilePicture(
  imageUri: string
): Promise<{ data: string | null; error: any }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: null, error: { message: 'User not authenticated' } };
  }

  try {
    // Read the file using Expo FileSystem as base64
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      // Some SDK versions don't expose EncodingType, but accept the string literal.
      encoding: 'base64',
    });

    // Convert base64 string to Uint8Array (ArrayBuffer view) for Supabase
    const binaryString = atob(base64);
    const arrayBuffer = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      arrayBuffer[i] = binaryString.charCodeAt(i);
    }

    const fileExt = imageUri.split('.').pop() || 'jpg';
    const fileName = `${user.id}-${Date.now()}.${fileExt}`;
    const filePath = `profile-pictures/${fileName}`;

    // Determine content type based on file extension
    const contentType = fileExt === 'png' ? 'image/png' : fileExt === 'gif' ? 'image/gif' : 'image/jpeg';

    // Upload to Supabase Storage (ArrayBuffer required for React Native)
    const { data, error } = await supabase.storage
      .from('profile-pictures')
      .upload(filePath, arrayBuffer, {
        contentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      console.error('Supabase upload error:', error);
      return { data: null, error: { message: error.message || 'Failed to upload image to storage' } };
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from('profile-pictures').getPublicUrl(filePath);

    return { data: publicUrl, error: null };
  } catch (error: any) {
    console.error('Error in uploadProfilePicture:', error);
    return { data: null, error: { message: error?.message || 'Unknown error occurred' } };
  }
}

/**
 * Pick image from device
 */
export async function pickImage(): Promise<{ 
  uri: string | null; 
  cancelled: boolean; 
  permissionDenied?: boolean;
}> {
  // Check current permission status first
  const { status: currentStatus } = await ImagePicker.getMediaLibraryPermissionsAsync();

  // If not granted yet, request it once
  if (currentStatus !== 'granted') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      // User did not grant permission
      return { uri: null, cancelled: true, permissionDenied: true };
    }
  }

  // Launch image picker
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (result.canceled) {
    return { uri: null, cancelled: true };
  }

  return { uri: result.assets[0].uri, cancelled: false };
}
