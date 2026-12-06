import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import ScreenHeader from '../components/ScreenHeader';
import InfoCard from '../components/InfoCard';
import AppButton from '../components/AppButton';
import StatusBadge from '../components/StatusBadge';
import colors from '../config/colors';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const urgencyOptions = [
  { label: 'Routine', type: 'normal' },
  { label: 'High', type: 'high' },
  { label: 'Urgent', type: 'urgent' },
];

export default function HospitalRequestScreen({ onBack, onGoHome }) {
  const [bloodGroup, setBloodGroup] = useState('O-');
  const [units, setUnits] = useState('2');
  const [urgency, setUrgency] = useState('Urgent');
  const [hospitalName, setHospitalName] = useState('Central City Hospital');

  function submitRequest() {
    const quantity = Number(units);
    if (!hospitalName.trim()) {
      Alert.alert('Missing hospital name', 'Enter a hospital or facility name for this demo request.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      Alert.alert('Invalid quantity', 'Enter a whole number between 1 and 20 for this demo.');
      return;
    }

    Alert.alert(
      'Demo request created',
      `Facility: ${hospitalName}\nBlood group: ${bloodGroup}\nUnits: ${quantity}\nUrgency: ${urgency}\n\nThis request is stored only in this app session. It has not been sent to donors or a hospital.`,
      [{ text: 'OK' }]
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Hospital request"
        subtitle="Create a sample blood resource request."
        onBack={onBack}
        onHome={onGoHome}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <InfoCard>
          <Text style={styles.label}>Hospital / facility name</Text>
          <TextInput
            value={hospitalName}
            onChangeText={setHospitalName}
            placeholder="Enter facility name"
            style={styles.input}
          />

          <Text style={styles.label}>Required blood group</Text>
          <View style={styles.groupGrid}>
            {bloodGroups.map((group) => (
              <TouchableOpacity
                key={group}
                onPress={() => setBloodGroup(group)}
                style={[styles.groupButton, bloodGroup === group && styles.groupSelected]}
              >
                <Text style={[styles.groupText, bloodGroup === group && styles.groupTextSelected]}>{group}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Number of units (demo)</Text>
          <TextInput
            value={units}
            onChangeText={(value) => setUnits(value.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            placeholder="e.g. 2"
            style={styles.input}
            maxLength={2}
          />

          <Text style={styles.label}>Urgency level</Text>
          {urgencyOptions.map((option) => (
            <TouchableOpacity
              key={option.label}
              onPress={() => setUrgency(option.label)}
              style={[styles.urgencyOption, urgency === option.label && styles.urgencySelected]}
            >
              <View style={styles.urgencyTextWrap}>
                <StatusBadge label={option.label} type={option.type} />
              </View>
              <Text style={styles.radio}>{urgency === option.label ? '●' : '○'}</Text>
            </TouchableOpacity>
          ))}
        </InfoCard>

        <Text style={styles.disclaimer}>
          Prototype only: blood group and quantity selections are demonstration fields. Clinical staff must determine patient compatibility and actual transfusion requirements.
        </Text>
        <AppButton title="Submit demo request" onPress={submitRequest} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 18, paddingBottom: 28 },
  label: { color: colors.text, fontSize: 13, fontWeight: '800', marginBottom: 8, marginTop: 8 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11, color: colors.text, backgroundColor: '#FFFFFF', marginBottom: 12 },
  groupGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 12 },
  groupButton: { width: '22%', paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center', backgroundColor: '#FFFFFF' },
  groupSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  groupText: { color: colors.text, fontWeight: '800' },
  groupTextSelected: { color: colors.white },
  urgencyOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, marginBottom: 8 },
  urgencySelected: { borderColor: colors.primary, backgroundColor: '#FFF8F8' },
  urgencyTextWrap: { flex: 1 },
  radio: { color: colors.primary, fontSize: 19, paddingHorizontal: 5 },
  disclaimer: { color: colors.muted, fontSize: 11, lineHeight: 17, marginBottom: 16 },
});
