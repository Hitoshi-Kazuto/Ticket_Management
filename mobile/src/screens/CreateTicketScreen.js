import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, ActivityIndicator,
  Platform, ActionSheetIOS, Modal, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../context/AuthContext';
import { createTicket } from '../api/tickets';
import { fetchDropdownValues } from '../api/dropdown';

// ── Generic bottom-sheet picker ──────────────────────────────────────────────
const PickerModal = ({ visible, options, onSelect, onClose, title, labelKey = 'label', valueKey = 'value' }) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={pickerStyles.overlay}>
      <View style={pickerStyles.sheet}>
        <View style={pickerStyles.header}>
          <Text style={pickerStyles.title}>{title}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={22} color="#374151" />
          </TouchableOpacity>
        </View>
        <FlatList
          data={options}
          keyExtractor={(_, i) => String(i)}
          renderItem={({ item }) => (
            <TouchableOpacity style={pickerStyles.option} onPress={() => { onSelect(item[valueKey]); onClose(); }}>
              <Text style={pickerStyles.optionText}>{item[labelKey]}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    </View>
  </Modal>
);

const pickerStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '55%', padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  option: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  optionText: { fontSize: 15, color: '#374151' },
});

// ── Attachment preview ────────────────────────────────────────────────────────
const AttachmentChip = ({ name, onRemove }) => (
  <View style={styles.attachChip}>
    <Ionicons name="document-attach-outline" size={14} color="#3b82f6" />
    <Text style={styles.attachName} numberOfLines={1}>{name}</Text>
    <TouchableOpacity onPress={onRemove}>
      <Ionicons name="close-circle" size={16} color="#9ca3af" />
    </TouchableOpacity>
  </View>
);

// ── Form Field ────────────────────────────────────────────────────────────────
const FormField = ({ label, required, children }) => (
  <View style={styles.field}>
    <Text style={styles.fieldLabel}>
      {label} {required && <Text style={{ color: '#ef4444' }}>*</Text>}
    </Text>
    {children}
  </View>
);

const SelectInput = ({ value, placeholder, onPress }) => (
  <TouchableOpacity style={styles.selectInput} onPress={onPress}>
    <Text style={value ? styles.selectValue : styles.selectPlaceholder}>
      {value || placeholder}
    </Text>
    <Ionicons name="chevron-down" size={16} color="#9ca3af" />
  </TouchableOpacity>
);

// ── Main Screen ───────────────────────────────────────────────────────────────
const CreateTicketScreen = ({ navigation }) => {
  const { user, token } = useAuth();
  const [dropdowns, setDropdowns] = useState({
    partners: [], softwares: [], categories: [], statuses: [], usernames: [], requested_by: [],
  });
  const [form, setForm] = useState({
    Title: '',
    Description: '',
    Priority: '',
    Status: 'Submitted',
    Partner_code: '',
    Organization: '',
    Software_Name: '',
    Category: '',
    Requested_by: '',
    Assigned_Staff: '',
  });
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dropdownLoading, setDropdownLoading] = useState(true);

  // Picker modal state
  const [activePicker, setActivePicker] = useState(null);

  useEffect(() => {
    loadDropdowns();
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    await ImagePicker.requestMediaLibraryPermissionsAsync();
    await ImagePicker.requestCameraPermissionsAsync();
  };

  const loadDropdowns = async () => {
    try {
      const data = await fetchDropdownValues(token);
      setDropdowns(data);

      if (user.role !== 'Admin' && user.role !== 'Helpdesk' && user.role !== 'Helpdesk-Vendor') {
        const normalizedRole = user.role === 'Partner' ? 'Partner' : 'Orbis';
        const partnerCode = user.partner_code || '';
        setForm((f) => ({
          ...f,
          Organization: normalizedRole,
          Partner_code: partnerCode,
          Requested_by: user.username,
        }));
      }
    } catch (e) {
      Alert.alert('Error', 'Could not load form data.');
    } finally {
      setDropdownLoading(false);
    }
  };

  const handleCamera = async () => {
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets?.length > 0) {
      const asset = result.assets[0];
      setAttachments((prev) => [
        ...prev,
        { uri: asset.uri, name: asset.fileName || `photo_${Date.now()}.jpg`, type: asset.mimeType || 'image/jpeg' },
      ]);
    }
  };

  const handleGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets?.length > 0) {
      const newFiles = result.assets.map((a) => ({
        uri: a.uri,
        name: a.fileName || `image_${Date.now()}.jpg`,
        type: a.mimeType || 'image/jpeg',
      }));
      setAttachments((prev) => [...prev, ...newFiles]);
    }
  };

  const handleDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (!result.canceled && result.assets?.length > 0) {
      const newFiles = result.assets.map((a) => ({
        uri: a.uri,
        name: a.name,
        type: a.mimeType || 'application/octet-stream',
      }));
      setAttachments((prev) => [...prev, ...newFiles]);
    }
  };

  const showAttachmentOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', '📷 Take Photo / Video', '🖼️ Photo Library', '📄 Documents'],
          cancelButtonIndex: 0,
        },
        (idx) => {
          if (idx === 1) handleCamera();
          if (idx === 2) handleGallery();
          if (idx === 3) handleDocument();
        }
      );
    } else {
      // Android: show a simple alert
      Alert.alert('Attach File', 'Choose source', [
        { text: 'Camera', onPress: handleCamera },
        { text: 'Gallery', onPress: handleGallery },
        { text: 'Document', onPress: handleDocument },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const handleSubmit = async () => {
    if (!form.Title.trim()) { Alert.alert('Required', 'Title is required.'); return; }
    if (!form.Priority) { Alert.alert('Required', 'Priority is required.'); return; }
    if (showStatusField && !form.Status) { Alert.alert('Required', 'Status is required.'); return; }
    if (!form.Software_Name) { Alert.alert('Required', 'Software is required.'); return; }
    if (!form.Category) { Alert.alert('Required', 'Category is required.'); return; }

    setLoading(true);
    try {
      const autoStatus = showStatusField ? form.Status : 'Submitted';
      const formData = new FormData();
      formData.append('Title', form.Title);
      formData.append('Description', form.Description);
      formData.append('Priority', form.Priority);
      formData.append('Status', autoStatus);
      formData.append('Partner_code', form.Partner_code);
      formData.append('Organization', form.Organization);
      formData.append('Software_Name', form.Software_Name);
      formData.append('Category', form.Category);
      formData.append('created_by', user.username);
      formData.append('Requested_by', form.Requested_by || user.username);

      if (form.Assigned_Staff) formData.append('Assigned_Staff', form.Assigned_Staff);

      attachments.forEach((file) => {
        formData.append('File_Path', {
          uri: file.uri,
          name: file.name,
          type: file.type,
        });
      });

      const res = await createTicket(user.role, formData, token);
      if (res.success) {
        navigation.goBack();
      } else {
        Alert.alert('Error', res.message || 'Failed to create ticket.');
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Could not create ticket. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Build picker options
  const partnerOptions = dropdowns.partners?.map((p) => ({ label: p.partner_name || p.partner_code, value: p.partner_code })) || [];
  const softwareOptions = dropdowns.softwares?.map((s) => ({ label: s.software_name, value: s.software_name })) || [];
  const categoryOptions = dropdowns.categories?.map((c) => ({ label: c.category, value: c.category })) || [];
  const statusOptions = dropdowns.statuses?.map((s) => ({ label: s.status, value: s.status })) || [];
  const staffOptions = dropdowns.usernames?.map((u) => ({ label: u.username, value: u.username })) || [];
  const requestedByOptions = dropdowns.requested_by?.map((u) => ({ label: u.username, value: u.username })) || [];
  const priorityOptions = [
    { label: 'Critical', value: 'Critical' },
    { label: 'High', value: 'High' },
    { label: 'Medium', value: 'Medium' },
    { label: 'Low', value: 'Low' },
  ];

  const pickerConfigs = {
    partner: { title: 'Select Partner', options: partnerOptions, field: 'Partner_code' },
    software: { title: 'Select Software', options: softwareOptions, field: 'Software_Name' },
    category: { title: 'Select Category', options: categoryOptions, field: 'Category' },
    status: { title: 'Select Status', options: statusOptions, field: 'Status' },
    priority: { title: 'Select Priority', options: priorityOptions, field: 'Priority' },
    staff: { title: 'Assign Staff', options: staffOptions, field: 'Assigned_Staff' },
    requested_by: { title: 'Requested By', options: requestedByOptions, field: 'Requested_by' },
  };

  const showAdminFields = user.role === 'Admin';
  const showHelpdeskFields = user.role === 'Helpdesk' || user.role === 'Helpdesk-Vendor';
  const showStatusField = user.role === 'Admin' || user.role === 'Helpdesk';

  if (dropdownLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={{ color: '#6b7280', marginTop: 12 }}>Loading form...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.formCard}>
          {/* Title */}
          <FormField label="Title" required>
            <TextInput
              style={styles.textInput}
              value={form.Title}
              onChangeText={(v) => setForm((f) => ({ ...f, Title: v }))}
              placeholder="Brief title of the issue"
              placeholderTextColor="#d1d5db"
            />
          </FormField>

          {/* Priority */}
          <FormField label="Priority" required>
            <SelectInput value={form.Priority} placeholder="Select priority" onPress={() => setActivePicker('priority')} />
          </FormField>

          {/* Status */}
          {showStatusField && (
            <FormField label="Status" required>
              <SelectInput value={form.Status} placeholder="Select status" onPress={() => setActivePicker('status')} />
            </FormField>
          )}

          {/* Software */}
          <FormField label="Software" required>
            <SelectInput value={form.Software_Name} placeholder="Select software" onPress={() => setActivePicker('software')} />
          </FormField>

          {/* Category */}
          <FormField label="Category" required>
            <SelectInput value={form.Category} placeholder="Select category" onPress={() => setActivePicker('category')} />
          </FormField>

          {/* Partner (Admin / Helpdesk) */}
          {(showAdminFields || showHelpdeskFields) && (
            <FormField label="Partner">
              <SelectInput value={form.Partner_code} placeholder="Select partner" onPress={() => setActivePicker('partner')} />
            </FormField>
          )}

          {/* Organization */}
          {(showAdminFields || showHelpdeskFields) && (
            <FormField label="Organization">
              <TextInput
                style={styles.textInput}
                value={form.Organization}
                onChangeText={(v) => setForm((f) => ({ ...f, Organization: v }))}
                placeholder="Organization name"
                placeholderTextColor="#d1d5db"
              />
            </FormField>
          )}

          {/* Requested By (Admin / Helpdesk) */}
          {(showAdminFields || showHelpdeskFields) && (
            <FormField label="Requested By">
              <SelectInput value={form.Requested_by} placeholder="Select user" onPress={() => setActivePicker('requested_by')} />
            </FormField>
          )}

          {/* Assign Staff (Admin / Helpdesk) */}
          {(showAdminFields || showHelpdeskFields) && (
            <FormField label="Assign Staff">
              <SelectInput value={form.Assigned_Staff} placeholder="Select staff" onPress={() => setActivePicker('staff')} />
            </FormField>
          )}

          {/* Description */}
          <FormField label="Description">
            <TextInput
              style={[styles.textInput, styles.textArea]}
              value={form.Description}
              onChangeText={(v) => setForm((f) => ({ ...f, Description: v }))}
              placeholder="Describe the issue in detail..."
              placeholderTextColor="#d1d5db"
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
          </FormField>

          {/* Attachments */}
          <FormField label="Attachments">
            <TouchableOpacity style={styles.attachBtn} onPress={showAttachmentOptions}>
              <Ionicons name="attach" size={20} color="#3b82f6" />
              <Text style={styles.attachBtnText}>Attach Files / Photos / Camera</Text>
            </TouchableOpacity>
            {attachments.length > 0 && (
              <View style={styles.attachList}>
                {attachments.map((file, idx) => (
                  <AttachmentChip
                    key={idx}
                    name={file.name}
                    onRemove={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                  />
                ))}
              </View>
            )}
          </FormField>
        </View>
      </ScrollView>

      {/* Submit */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.submitBtn, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="send" size={18} color="#fff" />
              <Text style={styles.submitBtnText}>Submit Ticket</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Picker Modal */}
      {activePicker && pickerConfigs[activePicker] && (
        <PickerModal
          visible={true}
          title={pickerConfigs[activePicker].title}
          options={pickerConfigs[activePicker].options}
          labelKey="label"
          valueKey="value"
          onSelect={(val) => setForm((f) => ({ ...f, [pickerConfigs[activePicker].field]: val }))}
          onClose={() => setActivePicker(null)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f3f4f6' },
  scroll: { padding: 16, paddingBottom: 100 },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  field: { marginBottom: 18 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 7 },
  textInput: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#111827',
  },
  textArea: { minHeight: 110 },
  selectInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    paddingHorizontal: 14,
    height: 48,
  },
  selectValue: { fontSize: 14, color: '#111827', fontWeight: '500' },
  selectPlaceholder: { fontSize: 14, color: '#d1d5db' },
  attachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#bfdbfe',
    borderStyle: 'dashed',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  attachBtnText: { color: '#3b82f6', fontSize: 14, fontWeight: '600' },
  attachList: { marginTop: 10, gap: 8 },
  attachChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  attachName: { flex: 1, fontSize: 12, color: '#3b82f6', fontWeight: '500' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  submitBtn: {
    backgroundColor: '#3b82f6',
    borderRadius: 14,
    height: 52,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  submitBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

export default CreateTicketScreen;
