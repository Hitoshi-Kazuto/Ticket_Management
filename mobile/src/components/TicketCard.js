import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import StatusBadge from './StatusBadge';

const TicketCard = ({ ticket, onPress }) => {
  const isOverdue = () => {
    if (['Closed', 'Resolved', 'Withdrawn', 'Withdraw'].includes(ticket.status)) return false;
    const created = new Date(ticket.created_time);
    const hours = (Date.now() - created) / (1000 * 60 * 60);
    return hours > 24;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  };

  return (
    <TouchableOpacity
      style={[styles.card, isOverdue() && styles.overdueCard]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.ticketId}>#{ticket.ticket_id}</Text>
          <StatusBadge label={ticket.priority} type="priority" />
        </View>
        <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
      </View>

      <Text style={styles.title} numberOfLines={2}>{ticket.title}</Text>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="person-outline" size={13} color="#6b7280" />
          <Text style={styles.metaText}>{ticket.requested_by}</Text>
        </View>
        {ticket.organization ? (
          <View style={styles.metaItem}>
            <Ionicons name="business-outline" size={13} color="#6b7280" />
            <Text style={styles.metaText} numberOfLines={1}>{ticket.organization}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <StatusBadge label={ticket.status} type="status" />
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={12} color="#9ca3af" />
          <Text style={styles.dateText}>{formatDate(ticket.created_time)}</Text>
        </View>
      </View>

      {ticket.assigned_staff ? (
        <View style={styles.assignedRow}>
          <Ionicons name="construct-outline" size={12} color="#3b82f6" />
          <Text style={styles.assignedText}>Assigned: {ticket.assigned_staff}</Text>
        </View>
      ) : (
        <View style={styles.assignedRow}>
          <Ionicons name="alert-circle-outline" size={12} color="#f59e0b" />
          <Text style={[styles.assignedText, { color: '#f59e0b' }]}>Not Assigned</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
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
    borderLeftColor: '#3b82f6',
  },
  overdueCard: {
    borderLeftColor: '#ef4444',
    backgroundColor: '#fff8f8',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ticketId: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6b7280',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  dateText: {
    fontSize: 11,
    color: '#9ca3af',
  },
  assignedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  assignedText: {
    fontSize: 11,
    color: '#3b82f6',
    fontWeight: '500',
  },
});

export default TicketCard;
