import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const PRIORITY_COLORS = {
  Critical: { bg: '#fee2e2', text: '#dc2626' },
  High:     { bg: '#ffedd5', text: '#ea580c' },
  Medium:   { bg: '#fef9c3', text: '#ca8a04' },
  Low:      { bg: '#dbeafe', text: '#2563eb' },
};

const StatusBadge = ({ label, type = 'status' }) => {
  if (!label) return null;

  let bg, textColor;

  if (type === 'priority') {
    const colors = PRIORITY_COLORS[label] || { bg: '#f3f4f6', text: '#374151' };
    bg = colors.bg;
    textColor = colors.text;
  } else {
    // Status
    const lower = label.toLowerCase();
    if (lower === 'closed' || lower === 'resolved') {
      bg = '#d1fae5'; textColor = '#059669';
    } else if (lower === 'withdraw' || lower === 'withdrawn') {
      bg = '#f3f4f6'; textColor = '#6b7280';
    } else if (lower === 'open' || lower === 'new') {
      bg = '#dbeafe'; textColor = '#2563eb';
    } else if (lower === 'in progress' || lower === 'in-progress') {
      bg = '#fef9c3'; textColor = '#92400e';
    } else {
      bg = '#ede9fe'; textColor = '#7c3aed';
    }
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: textColor }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
});

export default StatusBadge;
