import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Switch, FlatList, Alert, TouchableOpacity,
} from 'react-native';
import ScreenHeader from '../components/ScreenHeader';
import InfoCard from '../components/InfoCard';
import StatusBadge from '../components/StatusBadge';
import AppButton from '../components/AppButton';
import colors from '../config/colors';

const initialRequests = [
  {
    id: 'REQ-001',
    hospital: 'Central City Hospital',
    bloodGroup: 'O-',
    units: 2,
    urgency: 'Urgent',
    distance: '2.4 km',
    type: 'urgent',
  },
  {
    id: 'REQ-002',
    hospital: 'Community Medical Centre',
    bloodGroup: 'A+',
    units: 1,
    urgency: 'High',
    distance: '4.1 km',
    type: 'high',
  },
  {
    id: 'REQ-003',
    hospital: 'Hope Regional Hospital',
    bloodGroup: 'B+',
    units: 3,
    urgency: 'Routine',
    distance: '6.8 km',
    type: 'normal',
  },
];

export default function DonorDashboardScreen({ onOpenHospital, onGoHome }) {
  const [available, setAvailable] = useState(false);
  const [requests, setRequests] = useState(initialRequests);

  function respondToRequest(request, accepted) {
    const action = accepted ? 'accept this demo request' : 'decline this demo request';
    Alert.alert(
      accepted ? 'Confirm response' : 'Decline request',
      `Do you want to ${action} from ${request.hospital}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => {
            setRequests((current) => current.filter((item) => item.id !== request.id));
            Alert.alert('Demo response recorded', 'This is a local prototype. No hospital or donor has been contacted.');
          },
        },
      ]
    );
  }

  function renderRequest({ item }) {
    return (
      <InfoCard>
        <View style={styles.requestTop}>
          <Text style={styles.hospital}>{item.hospital}</Text>
          <StatusBadge label={item.urgency} type={item.type} />
        </View>
        <Text style={styles.requestInfo}>Blood group: <Text style={styles.strong}>{item.bloodGroup}</Text></Text>
        <Text style={styles.requestInfo}>Requested units: {item.units}</Text>
        <Text style={styles.requestInfo}>Distance: {item.distance} (sample data)</Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.acceptButton} onPress={() => respondToRequest(item, true)}>
            <Text style={styles.acceptText}>Accept</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.declineButton} onPress={() => respondToRequest(item, false)}>
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>
        </View>
      </InfoCard>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Donor dashboard"
        subtitle="Review sample requests and manage your demo availability."
        onHome={onGoHome}
      />
      <View style={styles.content}>
        <InfoCard style={styles.availabilityCard}>
          <View style={styles.availabilityRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Donor availability</Text>
              <Text style={styles.muted}>{available ? 'Marked available in this demo' : 'Currently unavailable'}</Text>
            </View>
            <Switch
              value={available}
              onValueChange={setAvailable}
              trackColor={{ false: '#C8CFDA', true: '#A8D8BD' }}
              thumbColor={available ? colors.success : '#FFFFFF'}
            />
          </View>
          <View style={styles.bloodGroupPill}>
            <Text style={styles.bloodGroupText}>Demo blood group: O-</Text>
          </View>
        </InfoCard>

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Nearby sample requests</Text>
          <Text style={styles.count}>{requests.length} requests</Text>
        </View>

        <FlatList
          data={requests}
          keyExtractor={(item) => item.id}
          renderItem={renderRequest}
          ListEmptyComponent={<Text style={styles.empty}>No sample requests remaining. Reopen the app to reset demo data.</Text>}
          contentContainerStyle={{ paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
        />

        <AppButton title="Create hospital request" onPress={onOpenHospital} style={{ marginBottom: 14 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, paddingHorizontal: 18 },
  availabilityCard: { marginBottom: 18 },
  availabilityRow: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  muted: { color: colors.muted, fontSize: 12, marginTop: 4 },
  bloodGroupPill: { marginTop: 14, backgroundColor: '#FCE8E8', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  bloodGroupText: { color: colors.primaryDark, fontWeight: '800', fontSize: 12 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  count: { color: colors.muted, fontSize: 12 },
  requestTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 },
  hospital: { color: colors.text, fontSize: 15, fontWeight: '800', flex: 1 },
  requestInfo: { color: colors.muted, fontSize: 13, marginBottom: 5 },
  strong: { color: colors.primary, fontWeight: '800' },
  buttonRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  acceptButton: { flex: 1, backgroundColor: colors.success, padding: 11, borderRadius: 10, alignItems: 'center' },
  declineButton: { flex: 1, backgroundColor: '#FCE8E8', padding: 11, borderRadius: 10, alignItems: 'center' },
  acceptText: { color: colors.white, fontWeight: '800' },
  declineText: { color: colors.danger, fontWeight: '800' },
  empty: { textAlign: 'center', color: colors.muted, padding: 24 },
});
