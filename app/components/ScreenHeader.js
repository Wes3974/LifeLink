import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import colors from '../config/colors';

export default function ScreenHeader({ title, subtitle, onBack, onHome }) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.topRow}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.navButton}>
            <Text style={styles.navText}>‹ Back</Text>
          </TouchableOpacity>
        ) : <View />}
        {onHome ? (
          <TouchableOpacity onPress={onHome} style={styles.navButton}>
            <Text style={styles.navText}>Home</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 18 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', minHeight: 30 },
  navButton: { paddingVertical: 4, paddingHorizontal: 2 },
  navText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', marginTop: 8 },
  subtitle: { color: colors.muted, fontSize: 14, marginTop: 5, lineHeight: 20 },
});
