import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useIsFocused } from '@react-navigation/native';
import {
  View, Text, FlatList, StyleSheet, TextInput,
  TouchableOpacity, RefreshControl, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { fetchActiveTickets } from '../api/tickets';
import TicketCard from '../components/TicketCard';
import LoadingSpinner from '../components/LoadingSpinner';

const PRIORITIES = ['All', 'Critical', 'High', 'Medium', 'Low'];

const TicketListScreen = ({ navigation }) => {
  const { user, token } = useAuth();
  const isFocused = useIsFocused();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const loadTickets = useCallback(async () => {
    try {
      const data = await fetchActiveTickets(
        user.role, user.username, user.partner_code, token
      );
      setTickets(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Error fetching tickets:', e);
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
      if (t.status === 'Withdraw' || t.status === 'Withdrawn') return false;
      const q = searchText.toLowerCase();
      const matchesSearch =
        !q ||
        [t.title, t.requested_by, t.organization, t.status, t.priority, t.category, t.software_name]
          .some((f) => f && f.toLowerCase().includes(q));
      const matchesPriority =
        priorityFilter === 'All' || t.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [tickets, searchText, priorityFilter]);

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
            placeholder="Search tickets..."
            placeholderTextColor="#d1d5db"
            returnKeyType="search"
          />
          {searchText ? (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          ) : null}
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('CreateTicket')}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Priority Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {PRIORITIES.map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.chip, priorityFilter === p && styles.chipActive]}
            onPress={() => setPriorityFilter(p)}
          >
            <Text style={[styles.chipText, priorityFilter === p && styles.chipTextActive]}>
              {p}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Count */}
      <View style={styles.countRow}>
        <Text style={styles.countText}>
          {filteredTickets.length} ticket{filteredTickets.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* List */}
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
              <Ionicons name="ticket-outline" size={56} color="#d1d5db" />
              <Text style={styles.emptyTitle}>No tickets found</Text>
              <Text style={styles.emptySub}>Try adjusting your search or filters</Text>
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
    gap: 10,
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  addBtn: {
    width: 44,
    height: 44,
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: '#fff',
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  chipActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#3b82f6',
  },
  chipText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  chipTextActive: { color: '#3b82f6' },
  countRow: {
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  countText: { fontSize: 12, color: '#9ca3af', fontWeight: '500' },
  list: { paddingVertical: 8, paddingBottom: 100 },
  empty: {
    alignItems: 'center',
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#374151' },
  emptySub: { fontSize: 13, color: '#9ca3af' },
});

export default TicketListScreen;
