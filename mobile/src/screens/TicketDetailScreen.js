import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, Modal, TextInput, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { fetchTicketUpdates, withdrawTicket, updateTicket } from '../api/tickets';
import { fetchDropdownValues } from '../api/dropdown';
import StatusBadge from '../components/StatusBadge';
import { API_URL } from '../config';

const DetailRow = ({ icon, label, value }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailLabel}>
      <Ionicons name={icon} size={15} color="#6b7280" />
      <Text style={styles.labelText}>{label}</Text>
    </View>
    <Text style={styles.valueText}>{value || '—'}</Text>
  </View>
);

const UpdateCard = ({ update }) => (
  <View style={styles.updateCard}>
    <View style={styles.updateHeader}>
      <Ionicons name="person-circle-outline" size={20} color="#3b82f6" />
      <Text style={styles.updateBy}>{update.created_by}</Text>
      <Text style={styles.updateDate}>
        {new Date(update.created_time).toLocaleDateString('en-GB', {
          day: '2-digit', month: 'short', year: 'numeric',
        })}
      </Text>
    </View>
    {update.user_description ? (
      <Text style={styles.updateDesc}>{update.user_description}</Text>
    ) : null}
    {update.technical_description ? (
      <View style={styles.techBlock}>
        <Text style={styles.techLabel}>Technical Note:</Text>
        <Text style={styles.techDesc}>{update.technical_description}</Text>
      </View>
    ) : null}
    {update.escalate ? (
      <View style={styles.escalateBadge}>
        <Ionicons name="arrow-up-circle" size={13} color="#7c3aed" />
        <Text style={styles.escalateText}>Escalated to: {update.escalate_to}</Text>
      </View>
    ) : null}
  </View>
);

const TicketDetailScreen = ({ route, navigation }) => {
  const { ticket: initialTicket } = route.params;
  const { user, token } = useAuth();
  const [ticket] = useState(initialTicket);
  const [updates, setUpdates] = useState([]);
  const [updatesLoading, setUpdatesLoading] = useState(true);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [statusOptions, setStatusOptions] = useState([]);
  const [staffOptions, setStaffOptions] = useState([]);
  const [updateForm, setUpdateForm] = useState({
    Status: ticket.status || '',
    Assigned_Staff: ticket.assigned_staff || '',
    Update_Description: '',
    Technical_Description: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const canUpdate = ['Admin', 'Helpdesk', 'Helpdesk-Vendor'].includes(user.role);
  const canWithdraw =
    (user.role === 'Partner' || user.role === 'Orbis') &&
    ticket.requested_by === user.username &&
    !['Closed', 'Resolved', 'Withdrawn', 'Withdraw'].includes(ticket.status);

  useEffect(() => {
    loadUpdates();
    if (canUpdate) loadDropdowns();
  }, []);

  const loadUpdates = async () => {
    try {
      const data = await fetchTicketUpdates(ticket.ticket_id, token);
      if (data.success && Array.isArray(data.updates)) {
        setUpdates(data.updates);
      }
    } catch (e) {
      console.error('Error loading updates:', e);
    } finally {
      setUpdatesLoading(false);
    }
  };

  const loadDropdowns = async () => {
    try {
      const data = await fetchDropdownValues(token);
      setStatusOptions(data.statuses || []);
      setStaffOptions(data.usernames || []);
    } catch (e) {}
  };

  const handleWithdraw = () => {
    Alert.alert('Withdraw Ticket', 'Are you sure you want to withdraw this ticket?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Withdraw',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await withdrawTicket(ticket.ticket_id, token);
            if (res.success) {
              Alert.alert('Success', 'Ticket withdrawn successfully.', [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } else {
              Alert.alert('Error', res.message || 'Failed to withdraw ticket.');
            }
          } catch (e) {
            Alert.alert('Error', 'Could not withdraw ticket.');
          }
        },
      },
    ]);
  };

  const handleSubmitUpdate = async () => {
    if (!updateForm.Update_Description.trim() && !updateForm.Status) {
      Alert.alert('Validation', 'Please add a description or change the status.');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('Status', updateForm.Status);
      formData.append('Assigned_Staff', updateForm.Assigned_Staff);
      formData.append('Update_Description', updateForm.Update_Description);
      formData.append('Technical_Description', updateForm.Technical_Description);
      formData.append('updated_by', user.username);
      formData.append('escalate', false);

      const res = await updateTicket(user.role, ticket.ticket_id, formData, token);
      if (res.success) {
        setShowUpdateModal(false);
        loadUpdates();
        Alert.alert('Success', 'Ticket updated successfully.');
      } else {
        Alert.alert('Error', 'Failed to update ticket.');
      }
    } catch (e) {
      Alert.alert('Error', 'Could not update ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Ticket Header Card */}
        <View style={styles.headerCard}>
          <View style={styles.ticketIdRow}>
            <Text style={styles.ticketId}>Ticket #{ticket.ticket_id}</Text>
            <StatusBadge label={ticket.priority} type="priority" />
          </View>
          <Text style={styles.ticketTitle}>{ticket.title}</Text>
          <View style={styles.badgeRow}>
            <StatusBadge label={ticket.status} type="status" />
          </View>
        </View>

        {/* Details Card */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>
          <DetailRow icon="person-outline" label="Requested By" value={ticket.requested_by} />
          <DetailRow icon="business-outline" label="Organization" value={ticket.organization} />
          <DetailRow icon="people-outline" label="Partner Code" value={ticket.partner_code} />
          <DetailRow icon="laptop-outline" label="Software" value={ticket.software_name} />
          <DetailRow icon="folder-outline" label="Category" value={ticket.category} />
          <DetailRow icon="construct-outline" label="Assigned To" value={ticket.assigned_staff || 'Not Assigned'} />
          <DetailRow icon="calendar-outline" label="Created" value={formatDate(ticket.created_time)} />
          {ticket.updated_time && (
            <DetailRow icon="refresh-outline" label="Last Updated" value={formatDate(ticket.updated_time)} />
          )}
        </View>

        {/* Description */}
        {ticket.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.descText}>{ticket.description}</Text>
          </View>
        ) : null}

        {/* Update History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Update History {updates.length > 0 ? `(${updates.length})` : ''}
          </Text>
          {updatesLoading ? (
            <ActivityIndicator color="#3b82f6" style={{ paddingVertical: 20 }} />
          ) : updates.length === 0 ? (
            <Text style={styles.noUpdates}>No updates yet.</Text>
          ) : (
            updates.map((u, idx) => <UpdateCard key={idx} update={u} />)
          )}
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.actions}>
        {canWithdraw && (
          <TouchableOpacity style={styles.withdrawBtn} onPress={handleWithdraw}>
            <Ionicons name="arrow-undo-outline" size={18} color="#f59e0b" />
            <Text style={styles.withdrawBtnText}>Withdraw</Text>
          </TouchableOpacity>
        )}
        {canUpdate && (
          <TouchableOpacity
            style={styles.updateBtn}
            onPress={() => setShowUpdateModal(true)}
          >
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.updateBtnText}>Update Ticket</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Update Modal */}
      <Modal
        visible={showUpdateModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowUpdateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Ticket #{ticket.ticket_id}</Text>
              <TouchableOpacity onPress={() => setShowUpdateModal(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {/* Status picker */}
              <Text style={styles.modalLabel}>Status</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {statusOptions.map((s) => (
                  <TouchableOpacity
                    key={s.status_name}
                    style={[
                      styles.optionChip,
                      updateForm.Status === s.status_name && styles.optionChipActive,
                    ]}
                    onPress={() => setUpdateForm((f) => ({ ...f, Status: s.status_name }))}
                  >
                    <Text style={[
                      styles.optionChipText,
                      updateForm.Status === s.status_name && styles.optionChipTextActive,
                    ]}>
                      {s.status_name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Assigned Staff picker (Admin only) */}
              {user.role === 'Admin' && (
                <>
                  <Text style={styles.modalLabel}>Assign Staff</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                    {staffOptions.map((s) => (
                      <TouchableOpacity
                        key={s.username}
                        style={[
                          styles.optionChip,
                          updateForm.Assigned_Staff === s.username && styles.optionChipActive,
                        ]}
                        onPress={() => setUpdateForm((f) => ({ ...f, Assigned_Staff: s.username }))}
                      >
                        <Text style={[
                          styles.optionChipText,
                          updateForm.Assigned_Staff === s.username && styles.optionChipTextActive,
                        ]}>
                          {s.username}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              {/* Update Description */}
              <Text style={styles.modalLabel}>Update Note</Text>
              <TextInput
                style={styles.textArea}
                value={updateForm.Update_Description}
                onChangeText={(v) => setUpdateForm((f) => ({ ...f, Update_Description: v }))}
                placeholder="Describe the update..."
                placeholderTextColor="#d1d5db"
                multiline
                numberOfLines={4}
              />

              {/* Technical Description (Admin/Helpdesk) */}
              {(user.role === 'Admin' || user.role === 'Helpdesk') && (
                <>
                  <Text style={styles.modalLabel}>Technical Note</Text>
                  <TextInput
                    style={styles.textArea}
                    value={updateForm.Technical_Description}
                    onChangeText={(v) => setUpdateForm((f) => ({ ...f, Technical_Description: v }))}
                    placeholder="Technical details (optional)..."
                    placeholderTextColor="#d1d5db"
                    multiline
                    numberOfLines={3}
                  />
                </>
              )}

              <TouchableOpacity
                style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                onPress={handleSubmitUpdate}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitBtnText}>Submit Update</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f3f4f6' },
  scroll: { padding: 16, paddingBottom: 120 },
  headerCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },
  ticketIdRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  ticketId: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
  ticketTitle: { fontSize: 20, fontWeight: '800', color: '#111827', lineHeight: 26, marginBottom: 10 },
  badgeRow: { flexDirection: 'row', gap: 8 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f9fafb' },
  detailLabel: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  labelText: { fontSize: 13, color: '#6b7280', fontWeight: '500' },
  valueText: { fontSize: 13, color: '#111827', fontWeight: '600', maxWidth: '55%', textAlign: 'right' },
  descText: { fontSize: 14, color: '#374151', lineHeight: 22 },
  noUpdates: { fontSize: 13, color: '#9ca3af', fontStyle: 'italic', textAlign: 'center', paddingVertical: 16 },
  updateCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#3b82f6',
  },
  updateHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  updateBy: { fontWeight: '700', fontSize: 13, color: '#111827', flex: 1 },
  updateDate: { fontSize: 11, color: '#9ca3af' },
  updateDesc: { fontSize: 13, color: '#374151', lineHeight: 20 },
  techBlock: { marginTop: 8, backgroundColor: '#ede9fe', padding: 10, borderRadius: 8 },
  techLabel: { fontSize: 11, fontWeight: '700', color: '#7c3aed', marginBottom: 4 },
  techDesc: { fontSize: 13, color: '#5b21b6', lineHeight: 18 },
  escalateBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  escalateText: { fontSize: 12, color: '#7c3aed', fontWeight: '600' },
  actions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 32,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  withdrawBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#fffbeb',
    borderWidth: 1.5,
    borderColor: '#f59e0b',
    borderRadius: 12,
    height: 48,
  },
  withdrawBtnText: { color: '#f59e0b', fontWeight: '700', fontSize: 14 },
  updateBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    height: 48,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  updateBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#111827' },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  optionChipActive: { backgroundColor: '#eff6ff', borderColor: '#3b82f6' },
  optionChipText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  optionChipTextActive: { color: '#3b82f6' },
  textArea: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    padding: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 90,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  submitBtn: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

export default TicketDetailScreen;
