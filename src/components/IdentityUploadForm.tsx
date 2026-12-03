// Identity by photos (method "upload": Didit is switched off). The viewer photographs their national ID (both sides)
// or passport (photo page), takes a selfie with the front camera (2026-12-03: the reviewer compares the face with the
// ID) and types what's on it; a rAiads super admin approves it.
// The server checks everything and refuses an ID number already used by another account (one ID = one account).
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Card, Field, Notice, Segmented } from '@/components/ui';
import { useUploadIdentity } from '@/features/identity';
import { errorMessage, fieldErrors } from '@/lib/api';
import type { DocumentTypeOption, MyIdentity, PickedPhoto } from '@/types/api';

// The camera or the gallery; the photo is lightly compressed so it stays under the server's size limit
async function pickPhoto(from: 'camera' | 'library', name: string, front = false): Promise<PickedPhoto | null | 'denied'> {
  const permission = from === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return 'denied';
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsEditing: false, ...(front ? { cameraType: ImagePicker.CameraType.front } : {}) };
  const result = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;
  const mimeType = asset.mimeType ?? 'image/jpeg';
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  return { uri: asset.uri, mimeType, fileName: asset.fileName ?? `${name}.${ext}` };
}

// selfie: the front camera only (no gallery, so it's a photo taken now) and a portrait preview
function PhotoField({ label, hint, photo, error, onChange, selfie = false }: { label: string; hint: string; photo: PickedPhoto | null; error?: string; onChange: (p: PickedPhoto) => void; selfie?: boolean }) {
  const [denied, setDenied] = useState(false);
  const choose = async (from: 'camera' | 'library') => {
    const picked = await pickPhoto(from, label.toLowerCase().replace(/\W+/g, '-'), selfie);
    setDenied(picked === 'denied');
    if (picked && picked !== 'denied') onChange(picked);
  };
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-text">{label}</Text>
      {photo ? (
        <Image source={{ uri: photo.uri }} contentFit="cover" style={selfie ? { width: '60%', aspectRatio: 0.75, borderRadius: 12, alignSelf: 'center' } : { width: '100%', aspectRatio: 1.6, borderRadius: 12 }} />
      ) : (
        <View className="items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface-muted p-6">
          <Text className="text-center text-xs text-text-muted">{hint}</Text>
        </View>
      )}
      <View className="flex-row gap-2">
        <View className="flex-1">
          <Button variant="secondary" icon="camera-outline" onPress={() => void choose('camera')}>
            {photo ? 'Retake' : selfie ? 'Take a selfie' : 'Take photo'}
          </Button>
        </View>
        {selfie ? null : (
          <View className="flex-1">
            <Button variant="ghost" icon="images-outline" onPress={() => void choose('library')}>
              Choose
            </Button>
          </View>
        )}
      </View>
      {denied ? <Notice tone="warning" message="Allow rAiads to use the camera or your photos in your phone's Settings." /> : null}
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  );
}

export default function IdentityUploadForm({ identity }: { identity: MyIdentity }) {
  const upload = useUploadIdentity();
  const types = identity.document_types ?? [];
  const [type, setType] = useState<DocumentTypeOption['value']>(types[0]?.value ?? 'national_id');
  const [fullName, setFullName] = useState('');
  const [birth, setBirth] = useState('');
  const [nationality, setNationality] = useState('');
  const [number, setNumber] = useState('');
  const [front, setFront] = useState<PickedPhoto | null>(null);
  const [back, setBack] = useState<PickedPhoto | null>(null);
  const [selfie, setSelfie] = useState<PickedPhoto | null>(null);
  const errors = fieldErrors(upload.error);
  const needsBack = types.find((t) => t.value === type)?.needs_back ?? type === 'national_id';

  return (
    <Card title="Verify your identity">
      <View className="gap-4">
        <Text className="text-sm text-text-muted">
          Photograph your national ID card (both sides) or your passport (the photo page), then take a selfie. A person from rAiads checks it. One ID can only be used by one rAiads account.
        </Text>
        {upload.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(upload.error)} /> : null}
        {types.length > 0 ? (
          <Segmented
            value={type}
            options={types.map((t) => ({ value: t.value, label: t.label, icon: t.value === 'passport' ? 'book-outline' : 'card-outline' }))}
            onChange={(v) => {
              setType(v);
              setBack(null);
            }}
          />
        ) : null}
        {errors.document_type ? <Text className="text-xs text-danger">{errors.document_type}</Text> : null}
        <Field label="Full name (as on the document)" icon="person-outline" autoCapitalize="words" value={fullName} onChangeText={setFullName} error={errors.full_name} />
        <Field label="Date of birth" icon="calendar-outline" placeholder="1995-04-30" keyboardType="numbers-and-punctuation" value={birth} onChangeText={setBirth} error={errors.date_of_birth} hint="Year-month-day" />
        <Field label="Nationality" icon="flag-outline" autoCapitalize="words" placeholder="Lebanese" value={nationality} onChangeText={setNationality} error={errors.nationality} />
        <Field label="Document number" icon="id-card-outline" autoCapitalize="characters" value={number} onChangeText={setNumber} error={errors.document_number} />
        <PhotoField
          label={needsBack ? 'Front of the ID' : 'Passport photo page'}
          hint="Lay it flat in good light, with all four corners showing and the text readable."
          photo={front}
          error={errors.front}
          onChange={setFront}
        />
        {needsBack ? <PhotoField label="Back of the ID" hint="Turn the card over and take the same kind of photo." photo={back} error={errors.back} onChange={setBack} /> : null}
        <PhotoField
          selfie
          label="Selfie"
          hint="Your face, straight on, in good light: no glasses, hat or mask. The reviewer compares it with your ID."
          photo={selfie}
          error={errors.selfie}
          onChange={setSelfie}
        />
        <Text className="text-xs text-text-muted">
          Up to {identity.max_file_mb ?? 10} MB per photo (JPEG, PNG or WebP). Your photos are stored privately on the rAiads server and only reviewers see them.
        </Text>
        <Button
          variant="accent"
          icon="cloud-upload-outline"
          loading={upload.isPending}
          onPress={() => upload.mutate({ full_name: fullName, date_of_birth: birth, nationality, document_type: type, document_number: number, front, back: needsBack ? back : null, selfie })}
        >
          Send for review
        </Button>
      </View>
    </Card>
  );
}
