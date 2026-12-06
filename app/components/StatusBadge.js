import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import colors from '../config/colors';

export default function StatusBadge({ label, type = 'normal' }) {
  const backgroundColor =
    type === 'urgent' ? '#FCE8E8' :
    type === 'high' ? '#FFF2D9' :
    type === 'success' ? '#E4F4EB' : '#E9EDF5';

  const color =
    type === 'urgent' ? colors.danger :
    type === 'high' ? '#9A6500' :
    type === 'success' ? colors.success : colors.navy;

  return (
    <View style={[styles.badge, { backgroundColor }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: 20, paddingVertical: 5, paddingHorizontal: 10 },
  text: { fontSize: 11, fontWeight: '800' },
});
