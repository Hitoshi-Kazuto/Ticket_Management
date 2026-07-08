import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useIsFocused } from '@react-navigation/native';
import {
  View, Text, FlatList, StyleSheet, TextInput,
  TouchableOpacity, RefreshControl, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { fetchClosedTickets } from '../api/tickets';
import TicketCard from '../components/TicketCard';
import LoadingSpinner from '../components/LoadingSpinner';

const STATUSES = ['All', 'Closed', 'Withdraw'];

const ClosedTicketsScreen = ({ navigation }) => {
  const { user, token } = useAuth();
  const isFocused = useIsFocused();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const loadTickets = useCallback(async () => {
    try {
      const data = await fetchClosedTickets(
        user.role, user.username, user.partner_code, token
      );
      setTickets(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Error fetching closed tickets:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, token]);

  useEffect(() => {
    if (isFocused) {
      loadTickets();
    }
  }, [isFocused, loadTickets]);

  const onRefresh = () => {
    setRefreshing(true);
    loadTickets();
  };

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      const q = searchText.toLowerCase();
      const matchesSearch =
        !q ||
        [t.title, t.requested_by, t.organization, t.status, t.priority, t.category]
          .some((f) => f && f.toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [tickets, searchText, statusFilter]);

  const renderItem = ({ item }) => (
    <TicketCard
      ticket={item}
      onPress={() => navigation.navigate('TicketDetail', { ticket: item })}
    />
  );

  return (
    <View style={styles.root}>
      {/* Search Bar */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search closed tickets..."
            placeholderTextColor="#d1d5db"
          />
          {searchText ? (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Status Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {STATUSES.map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.chip, statusFilter === s && styles.chipActive]}
            onPress={() => setStatusFilter(s)}
          >
            <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>{s === 'Withdraw' ? 'Withdrawn' : s}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.countRow}>
        <Text style={styles.countText}>{filteredTickets.length} ticket{filteredTickets.length !== 1 ? 's' : ''}</Text>
      </View>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <FlatList
          data={filteredTickets}
          keyExtractor={(item) => String(item.ticket_id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="archive-outline" size={56} color="#d1d5db" />
              <Text style={styles.emptyTitle}>No closed tickets</Text>
              <Text style={styles.emptySub}>Closed and withdrawn tickets appear here</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f3f4f6' },
  searchRow: {
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#111827' },
  filterRow: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#fff', gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 6,
    backgroundColor: '#f3f4f6', borderRadius: 20, marginRight: 8,
    borderWidth: 1.5, borderColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#eff6ff', borderColor: '#3b82f6' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  chipTextActive: { color: '#3b82f6' },
  countRow: { paddingHorizontal: 20, paddingVertical: 8 },
  countText: { fontSize: 12, color: '#9ca3af', fontWeight: '500' },
  list: { paddingVertical: 8, paddingBottom: 100 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#374151' },
  emptySub: { fontSize: 13, color: '#9ca3af' },
});

export default ClosedTicketsScreen;
