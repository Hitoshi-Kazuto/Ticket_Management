import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Modal, ScrollView, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { fetchUnassignedTickets, assignStaff } from '../api/tickets';
import { fetchDropdownValues } from '../api/dropdown';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';

const AssignStaffScreen = () => {
  const { user, token } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [staffOptions, setStaffOptions] = useState([]);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);

  // Modal state
  const [modalTicket, setModalTicket] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [ticketData, dropdownData] = await Promise.all([
        fetchUnassignedTickets(token),
        fetchDropdownValues(token),
      ]);
      setTickets(Array.isArray(ticketData) ? ticketData : []);
      setStaffOptions(dropdownData.usernames || []);
      setCategoryOptions(dropdownData.categories || []);
      setStatusOptions(dropdownData.statuses || []);
    } catch (e) {
      console.error('Error loading assign-staff data:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const openModal = (ticket) => {
    setModalTicket(ticket);
    setSelectedStaff('');
    setSelectedCategory(ticket.category || '');
    setSelectedStatus(ticket.status || '');
  };

  const handleAssign = async () => {
    if (!selectedStaff) { Alert.alert('Required', 'Please select a staff member.'); return; }
    setSubmitting(true);
    try {
      const res = await assignStaff(
        modalTicket.ticket_id,
        { Assigned_Staff: selectedStaff, Category: selectedCategory, Status: selectedStatus },
        token
      );
      if (res.success) {
        setModalTicket(null);
        Alert.alert('Success', `Ticket assigned to ${selectedStaff}.`);
        loadData();
      } else {
        Alert.alert('Error', 'Failed to assign staff.');
      }
    } catch (e) {
      Alert.alert('Error', 'Could not assign staff.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

  const renderTicket = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => openModal(item)} activeOpacity={0.85}>
      <View style={styles.cardHeader}>
        <Text style={styles.ticketId}>#{item.ticket_id}</Text>
        <StatusBadge label={item.priority} type="priority" />
      </View>
      <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Ionicons name="person-outline" size={13} color="#6b7280" />
          <Text style={styles.metaText}>{item.requested_by}</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={13} color="#6b7280" />
          <Text style={styles.metaText}>{formatDate(item.created_time)}</Text>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <StatusBadge label={item.status} type="status" />
        <View style={styles.assignBtn}>
          <Ionicons name="person-add-outline" size={14} color="#3b82f6" />
          <Text style={styles.assignBtnText}>Assign</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const ChipPicker = ({ options, selected, onSelect, labelKey = 'username' }) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
      {options.map((o) => {
        const val = o[labelKey] || o.status_name || o.category_name;
        return (
          <TouchableOpacity
            key={val}
            style={[styles.chip, selected === val && styles.chipActive]}
            onPress={() => onSelect(val)}
          >
            <Text style={[styles.chipText, selected === val && styles.chipTextActive]}>{val}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  return (
    <View style={styles.root}>
      <View style={styles.statsBar}>
        <Ionicons name="ticket-outline" size={18} color="#3b82f6" />
        <Text style={styles.statsText}>{tickets.length} unassigned ticket{tickets.length !== 1 ? 's' : ''}</Text>
      </View>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => String(item.ticket_id)}
          renderItem={renderTicket}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="checkmark-circle-outline" size={56} color="#22c55e" />
              <Text style={styles.emptyTitle}>All tickets assigned!</Text>
              <Text style={styles.emptySub}>No unassigned tickets remaining</Text>
            </View>
          }
        />
      )}

      {/* Assign Modal */}
      <Modal visible={!!modalTicket} transparent animationType="slide" onRequestClose={() => setModalTicket(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign Staff</Text>
              <TouchableOpacity onPress={() => setModalTicket(null)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {modalTicket && (
              <ScrollView>
                <View style={styles.modalTicketInfo}>
                  <Text style={styles.modalTicketId}>#{modalTicket.ticket_id}</Text>
                  <Text style={styles.modalTicketTitle}>{modalTicket.title}</Text>
                </View>

                <Text style={styles.modalLabel}>Select Staff Member *</Text>
                <ChipPicker options={staffOptions} selected={selectedStaff} onSelect={setSelectedStaff} labelKey="username" />

                <Text style={styles.modalLabel}>Category</Text>
                <ChipPicker options={categoryOptions} selected={selectedCategory} onSelect={setSelectedCategory} labelKey="category_name" />

                <Text style={styles.modalLabel}>Status</Text>
                <ChipPicker options={statusOptions} selected={selectedStatus} onSelect={setSelectedStatus} labelKey="status_name" />

                <TouchableOpacity
                  style={[styles.submitBtn, (!selectedStaff || submitting) && { opacity: 0.6 }]}
                  onPress={handleAssign}
                  disabled={!selectedStaff || submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="person-add" size={18} color="#fff" />
                      <Text style={styles.submitBtnText}>Confirm Assignment</Text>
                    </>
                  )}
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f3f4f6' },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#bfdbfe',
  },
  statsText: { fontSize: 13, fontWeight: '600', color: '#1d4ed8' },
  list: { paddingVertical: 8, paddingBottom: 100 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  ticketId: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 8, lineHeight: 20 },
  cardMeta: { flexDirection: 'row', gap: 16, marginBottom: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: '#6b7280' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  assignBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  assignBtnText: { color: '#3b82f6', fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#374151' },
  emptySub: { fontSize: 13, color: '#9ca3af' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
  modalTicketInfo: { backgroundColor: '#f9fafb', borderRadius: 12, padding: 14, marginBottom: 18 },
  modalTicketId: { fontSize: 11, color: '#6b7280', fontWeight: '600', marginBottom: 4 },
  modalTicketTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  modalLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7,
    backgroundColor: '#f3f4f6', borderRadius: 20, marginRight: 8,
    borderWidth: 1.5, borderColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#eff6ff', borderColor: '#3b82f6' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  chipTextActive: { color: '#3b82f6' },
  submitBtn: {
    backgroundColor: '#3b82f6', borderRadius: 14, height: 52,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 10, marginTop: 8, marginBottom: 8,
  },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});

export default AssignStaffScreen;
