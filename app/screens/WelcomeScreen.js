import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import AppButton from '../components/AppButton';
import colors from '../config/colors';

export default function WelcomeScreen({ onGetStarted }) {
  return (
    <View style={styles.container}>
      <View style={styles.logoMark}>
        <Text style={styles.logoMarkText}>♥</Text>
      </View>
      <Text style={styles.title}>LifeLink</Text>
      <Text style={styles.subtitle}>Connecting blood donors with hospitals.</Text>
      <Text style={styles.description}>Every donation can make a difference.</Text>

      <View style={styles.actions}>
        <AppButton title="Get started" onPress={onGetStarted} />
        <Text style={styles.note}>A student-built blood resource coordination prototype</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 26,
  },
  logoMark: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  logoMarkText: { color: colors.white, fontSize: 34, fontWeight: '800' },
  title: { color: colors.white, fontSize: 42, fontWeight: '900', letterSpacing: 0.3 },
  subtitle: { color: colors.white, fontSize: 17, textAlign: 'center', marginTop: 14, lineHeight: 25 },
  description: { color: '#D5DCE7', fontSize: 14, textAlign: 'center', marginTop: 16 },
  actions: { width: '100%', marginTop: 54 },
  note: { color: '#B8C3D2', fontSize: 11, textAlign: 'center', marginTop: 16 },
});
