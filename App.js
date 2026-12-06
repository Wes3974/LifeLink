import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView,
  StyleSheet, Switch, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SecureStore from 'expo-secure-store';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import colors from './app/config/colors';
import { apiRequest } from './app/config/api';

const GROUPS=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const URGENCIES=['routine','high','urgent'];

function Button({title,onPress,secondary=false,disabled=false,small=false}) {
  return <TouchableOpacity disabled={disabled} onPress={onPress}
    style={[styles.button,secondary&&styles.secondary,small&&styles.smallButton,disabled&&styles.disabled]}>
    <Text style={styles.buttonText}>{title}</Text>
  </TouchableOpacity>;
}
function Field({label,value,onChangeText,placeholder,secureTextEntry,keyboardType='default',autoCapitalize='sentences',multiline=false}) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text>
    <TextInput style={[styles.input,multiline&&styles.multiline]} value={value==null?'':String(value)}
      onChangeText={onChangeText} placeholder={placeholder||label} placeholderTextColor="#8993A4"
      secureTextEntry={secureTextEntry} keyboardType={keyboardType} autoCapitalize={autoCapitalize}
      multiline={multiline}/></View>;
}
function Header({title,onBack,onHome}) {
  return <View style={styles.header}><View style={styles.headerRow}>
    <TouchableOpacity onPress={onBack}><Text style={styles.link}>‹ Back</Text></TouchableOpacity>
    <TouchableOpacity onPress={onHome}><Text style={styles.link}>Dashboard</Text></TouchableOpacity>
  </View><Text style={styles.heading}>{title}</Text></View>;
}
function Card({children}) { return <View style={styles.card}>{children}</View>; }
function Choice({items,value,onChange}) {
  return <View style={styles.choices}>{items.map(item=><TouchableOpacity key={item} onPress={()=>onChange(item)}
    style={[styles.choice,value===item&&styles.choiceActive]}><Text style={[styles.choiceText,value===item&&styles.choiceTextActive]}>{item}</Text></TouchableOpacity>)}</View>;
}
function Welcome({go}) {
  return <View style={styles.welcome}><View style={styles.logo}><Text style={styles.logoText}>♥</Text></View>
    <Text style={styles.brand}>LifeLink</Text><Text style={styles.welcomeSubtitle}>Connecting blood donors with hospitals.</Text>
    <Text style={styles.welcomeBody}>A coordinated platform for blood donation requests and donor responses.</Text>
    <View style={{width:'100%',marginTop:42}}><Button title="Sign in" onPress={()=>go('login')}/>
      <Button title="Create an account" secondary onPress={()=>go('register')}/></View>
  </View>;
}
function AuthScreen({mode,go,onAuthenticated}) {
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('');
  const [role,setRole]=useState('donor'),[bloodGroup,setBloodGroup]=useState('O+'),[busy,setBusy]=useState(false);
  const register=mode==='register';
  async function submit() {
    if(!email.trim()||!password||(register&&!name.trim())) return Alert.alert('Missing information','Complete all required fields.');
    if(password.length<8) return Alert.alert('Password too short','Use at least 8 characters.');
    setBusy(true);
    try {
      const data=await apiRequest(register?'/auth/register':'/auth/login',{method:'POST',body:JSON.stringify(register?
        {name:name.trim(),email:email.trim().toLowerCase(),password,role,bloodGroup:role==='donor'?bloodGroup:null}:
        {email:email.trim().toLowerCase(),password})});
      await SecureStore.setItemAsync('lifelink_token',data.token);
      onAuthenticated(data.user);
    } catch(e){Alert.alert('Unable to continue',e.message);}
    finally{setBusy(false);}
  }
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView contentContainerStyle={styles.formScreen} keyboardShouldPersistTaps="handled">
      <Header title={register?'Create account':'Welcome back'} onBack={()=>go('welcome')} onHome={()=>go('welcome')}/>
      <Text style={styles.muted}>{register?'Join the LifeLink community.':'Sign in to your LifeLink account.'}</Text>
      {register&&<><Field label="Full name" value={name} onChangeText={setName}/>
        <Text style={styles.label}>Account type</Text><Choice items={['donor','hospital']} value={role} onChange={setRole}/>
        {role==='donor'&&<><Text style={styles.label}>Blood group</Text><Choice items={GROUPS} value={bloodGroup} onChange={setBloodGroup}/></>}</>}
      <Field label="Email address" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"/>
      <Field label="Password (minimum 8 characters)" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none"/>
      <Button title={busy?'Please wait…':register?'Create account':'Sign in'} onPress={submit} disabled={busy}/>
      {busy&&<ActivityIndicator color={colors.primary} style={{marginTop:12}}/>}
      <TouchableOpacity onPress={()=>go(register?'login':'register')} style={{padding:16}}>
        <Text style={styles.link}>{register?'Already registered? Sign in':'New to LifeLink? Create an account'}</Text></TouchableOpacity>
      {register&&<Text style={styles.muted}>Administrator accounts must be provisioned by the system operator; public registration cannot create admins.</Text>}
    </ScrollView></KeyboardAvoidingView>;
}
function Dashboard({user,go,logout}) {
  const [requests,setRequests]=useState([]),[responses,setResponses]=useState([]),[busy,setBusy]=useState(true);
  const [availability,setAvailability]=useState(Boolean(user.availability)),[expanded,setExpanded]=useState(null);
  const [hospitalResponses,setHospitalResponses]=useState({}),[working,setWorking]=useState({});
  const donor=user.role==='donor',hospital=user.role==='hospital';
  async function load() {
    setBusy(true);
    try {
      const data=await apiRequest('/requests');setRequests(data.requests||[]);
      if(donor){const r=await apiRequest('/requests/my/responses');setResponses(r.responses||[]);}
    } catch(e){Alert.alert('Could not load dashboard',e.message);}
    finally{setBusy(false);}
  }
  useEffect(()=>{load();},[]);
  async function setGeneralAvailability(value) {
    setAvailability(value);
    try {const data=await apiRequest('/auth/me',{method:'PATCH',body:JSON.stringify({availability:value})});}
    catch(e){setAvailability(!value);Alert.alert('Availability not updated',e.message);}
  }
  async function donorResponse(req) {
    const previous=responses.find(r=>String(r.request_id)===String(req.id));
    const next=previous?.response_status==='available'?'unavailable':'available';
    setWorking(p=>({...p,[req.id]:true}));
    try {await apiRequest(`/requests/${req.id}/responses`,{method:'POST',body:JSON.stringify({responseStatus:next})});await load();}
    catch(e){Alert.alert('Response failed',e.message);}
    finally{setWorking(p=>({...p,[req.id]:false}));}
  }
  async function showResponses(req) {
    if(String(expanded)===String(req.id)){setExpanded(null);return;}
    setExpanded(req.id);
    try {const d=await apiRequest(`/requests/${req.id}/responses`);setHospitalResponses(p=>({...p,[req.id]:d.responses||[]}));}
    catch(e){Alert.alert('Could not load responses',e.message);}
  }
  async function decide(req,resp,status) {
    try {
      await apiRequest(`/requests/${req.id}/responses/${resp.id}`,{method:'PATCH',body:JSON.stringify({responseStatus:status})});
      const d=await apiRequest(`/requests/${req.id}/responses`);
      setHospitalResponses(p=>({...p,[req.id]:d.responses||[]}));
      setExpanded(req.id);
    } catch(e){Alert.alert('Could not update response',e.message);}
  }
  async function updateRequest(req,status) {
    try {await apiRequest(`/requests/${req.id}`,{method:'PATCH',body:JSON.stringify({status})});await load();}
    catch(e){Alert.alert('Could not update request',e.message);}
  }
  function confirmStatus(req,status) {
    Alert.alert('Confirm request update',`Change this request to "${status}"?`,[
      {text:'Cancel',style:'cancel'},{text:'Confirm',onPress:()=>updateRequest(req,status)}]);
  }
  return <View style={styles.page}><Header title={donor?'Donor dashboard':'Hospital dashboard'} onBack={()=>go('welcome')} onHome={()=>go('dashboard')}/>
    <ScrollView contentContainerStyle={styles.pageContent}>
      <Card><Text style={styles.cardTitle}>Hello, {user.name}</Text><Text style={styles.muted}>{user.role} workspace</Text>
        <Text style={styles.bloodChip}>{user.bloodGroup||'Blood group not set'}</Text></Card>
      {donor&&<Card><View style={styles.rowBetween}><View style={{flex:1}}><Text style={styles.cardTitle}>General availability</Text>
        <Text style={styles.muted}>Allow hospitals to know you may be contacted.</Text></View>
        <Switch value={availability} onValueChange={setGeneralAvailability}/></View>
        <Text style={[styles.status,{color:availability?colors.success:colors.muted}]}>{availability?'Available':'Unavailable'}</Text></Card>}
      <View style={styles.rowBetween}><Text style={styles.sectionTitle}>{donor?'Open blood requests':'Your hospital requests'}</Text>
        <TouchableOpacity onPress={load}><Text style={styles.link}>Refresh</Text></TouchableOpacity></View>
      {busy?<ActivityIndicator color={colors.primary}/>:requests.length===0?<Card><Text style={styles.muted}>No requests to display.</Text></Card>:
        requests.map(req=>{
          const own=responses.find(r=>String(r.request_id)===String(req.id));
          return <Card key={String(req.id)}>
            <View style={styles.rowBetween}><Text style={styles.cardTitle}>{req.facility_name}</Text><Text style={styles.urgency}>{req.urgency}</Text></View>
            <Text style={styles.muted}>Blood group: {req.blood_group}  •  Units: {req.units}</Text>
            <Text style={styles.muted}>Lifecycle: {req.status}  •  Review: {req.approval_status||'approved'}</Text>
            {donor&&<><Text style={styles.status}>Your response: {own?.response_status||'Not responded'}</Text>
              <Button small secondary={own?.response_status==='available'} disabled={!!working[req.id]}
                title={working[req.id]?'Saving…':own?.response_status==='available'?'Withdraw availability':"I'm available"}
                onPress={()=>donorResponse(req)}/></>}
            {hospital&&<><View style={styles.buttonRow}>
              <Button small title="Edit details" secondary onPress={()=>go('editRequest',req)}/>
              <Button small title="View donors" secondary onPress={()=>showResponses(req)}/>
            </View>
            <View style={styles.buttonRow}>
              {req.status==='open'&&<Button small title="In progress" onPress={()=>confirmStatus(req,'in_progress')}/>}
              {req.status!=='fulfilled'&&req.status!=='cancelled'&&<Button small title="Fulfil" onPress={()=>confirmStatus(req,'fulfilled')}/>}
              {req.status!=='cancelled'&&req.status!=='fulfilled'&&<Button small title="Cancel" secondary onPress={()=>confirmStatus(req,'cancelled')}/>}
            </View>
            {String(expanded)===String(req.id)&&<View style={styles.responsePanel}>
              {(hospitalResponses[req.id]||[]).length===0?<Text style={styles.muted}>No donors have responded yet. Refresh the donor list to check again.</Text>:
                hospitalResponses[req.id].map(resp=><View key={String(resp.id)} style={styles.donorRow}>
                  <Text style={styles.cardTitle}>{resp.name}</Text>
                  <Text style={styles.muted}>Blood group: {resp.blood_group||'Not provided'} • Phone: {resp.phone||'Not provided'}</Text>
                  <Text style={styles.muted}>Location: {resp.location||'Not provided'} • Last donation: {resp.lastDonationDate||'Not provided'}</Text>
                  <Text style={styles.status}>Response: {resp.response_status}</Text>
                  {resp.response_status==='available'&&<View style={styles.buttonRow}>
                    <Button small title="Accept" onPress={()=>decide(req,resp,'accepted')}/>
                    <Button small title="Decline" secondary onPress={()=>decide(req,resp,'declined')}/>
                  </View>}
                </View>)}
            </View>}</>}
          </Card>;
        })}
      {hospital&&<Button title="Create a blood request" onPress={()=>go('request')}/>}
      {donor&&<><Text style={styles.sectionTitle}>My response history</Text>
        {responses.length===0?<Text style={styles.muted}>Your request responses will appear here.</Text>:responses.map(r=>
          <Card key={String(r.id)}><Text style={styles.cardTitle}>{r.facility_name}</Text>
            <Text style={styles.muted}>{r.blood_group} • Request {r.request_status}</Text>
            <Text style={styles.status}>Your response: {r.response_status}</Text></Card>)}</>}
      <Button title="My profile" secondary onPress={()=>go('profile')}/>
      {user.role==='admin'&&<Button title="Administration" onPress={()=>go('admin')}/>}
      <TouchableOpacity onPress={logout} style={{padding:18}}><Text style={styles.link}>Sign out</Text></TouchableOpacity>
    </ScrollView></View>;
}
function RequestForm({go,request,onSaved}) {
  const [facility,setFacility]=useState(request?.facility_name||''),[group,setGroup]=useState(request?.blood_group||'O-');
  const [units,setUnits]=useState(String(request?.units||2)),[urgency,setUrgency]=useState(request?.urgency||'urgent'),[busy,setBusy]=useState(false);
  async function submit(){
    const n=Number(units);
    if(!facility.trim()||!Number.isInteger(n)||n<1||n>20)return Alert.alert('Check the form','Enter a facility and units between 1 and 20.');
    setBusy(true);
    try {
      const body={facilityName:facility.trim(),bloodGroup:group,units:n,urgency};
      await apiRequest(request?`/requests/${request.id}`:'/requests',{method:request?'PATCH':'POST',body:JSON.stringify(body)});
      Alert.alert('Saved','The request has been saved.');onSaved();
    }catch(e){Alert.alert('Could not save request',e.message);}
    finally{setBusy(false);}
  }
  return <View style={styles.page}><Header title={request?'Edit request':'New blood request'} onBack={()=>go('dashboard')} onHome={()=>go('dashboard')}/>
    <ScrollView contentContainerStyle={styles.pageContent}><Text style={styles.muted}>Enter accurate details for your healthcare facility.</Text>
      <Field label="Facility name" value={facility} onChangeText={setFacility}/>
      <Text style={styles.label}>Required blood group</Text><Choice items={GROUPS} value={group} onChange={setGroup}/>
      <Field label="Number of units (1–20)" value={units} onChangeText={v=>setUnits(v.replace(/[^0-9]/g,''))} keyboardType="number-pad"/>
      <Text style={styles.label}>Urgency</Text><Choice items={URGENCIES} value={urgency} onChange={setUrgency}/>
      <Text style={styles.disclaimer}>Clinical staff must determine transfusion requirements and compatibility. LifeLink does not make medical decisions.</Text>
      <Button title={busy?'Saving…':'Save request'} onPress={submit} disabled={busy}/>
    </ScrollView></View>;
}
function Profile({user,setUser,go}) {
  const [name,setName]=useState(user.name||''),[phone,setPhone]=useState(user.phone||''),[location,setLocation]=useState(user.location||'');
  const [group,setGroup]=useState(user.bloodGroup||'O+'),[last,setLast]=useState(user.lastDonationDate?String(user.lastDonationDate).slice(0,10):'');
  const [emergency,setEmergency]=useState(user.emergencyContact||''),[busy,setBusy]=useState(false);
  async function save(){
    if(!name.trim())return Alert.alert('Name required','Enter your name.');
    if(last&&!/^\d{4}-\d{2}-\d{2}$/.test(last))return Alert.alert('Invalid date','Use YYYY-MM-DD for last donation date.');
    setBusy(true);
    try{const d=await apiRequest('/auth/me',{method:'PATCH',body:JSON.stringify({name:name.trim(),phone,location,bloodGroup:user.role==='donor'?group:null,lastDonationDate:user.role==='donor'?last:null,emergencyContact:emergency})});
      setUser(d.user);Alert.alert('Profile updated','Your changes have been saved.');go('dashboard');
    }catch(e){Alert.alert('Profile not saved',e.message);}finally{setBusy(false);}
  }
  return <View style={styles.page}><Header title="My profile" onBack={()=>go('dashboard')} onHome={()=>go('dashboard')}/>
    <ScrollView contentContainerStyle={styles.pageContent}><Card><Text style={styles.cardTitle}>{user.email}</Text>
      <Text style={styles.muted}>Account type: {user.role}</Text><Text style={styles.muted}>Email changes are disabled until verification is implemented.</Text></Card>
      <Field label="Full name" value={name} onChangeText={setName}/>
      <Field label="Phone / contact number" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/>
      <Field label="District / location" value={location} onChangeText={setLocation}/>
      {user.role==='donor'&&<><Text style={styles.label}>Blood group</Text><Choice items={GROUPS} value={group} onChange={setGroup}/>
        <Field label="Last donation date (YYYY-MM-DD)" value={last} onChangeText={setLast} placeholder="e.g. 2026-08-15"/></>}
      <Field label="Emergency contact (optional)" value={emergency} onChangeText={setEmergency} placeholder="Name and phone number"/>
      <Text style={styles.disclaimer}>Only share information you are comfortable providing. Last donation date and contact details are shown to the hospital managing a request you respond to. Email verification is not yet configured.</Text>
      <Button title={busy?'Saving…':'Save profile'} onPress={save} disabled={busy}/></ScrollView></View>;
}
function AdminDashboard({go}) {
  const [users,setUsers]=useState([]),[requests,setRequests]=useState([]),[overview,setOverview]=useState(null),[tab,setTab]=useState('requests'),[busy,setBusy]=useState(true);
  async function load(){setBusy(true);try{const [u,r,o]=await Promise.all([apiRequest('/admin/users'),apiRequest('/admin/requests'),apiRequest('/admin/overview')]);setUsers(u.users||[]);setRequests(r.requests||[]);setOverview(o);}catch(e){Alert.alert('Admin data unavailable',e.message);}finally{setBusy(false);}}
  useEffect(()=>{load();},[]);
  async function userStatus(u,status){try{await apiRequest(`/admin/users/${u.id}/status`,{method:'PATCH',body:JSON.stringify({status})});await load();}catch(e){Alert.alert('Could not update account',e.message);}}
  async function review(r,status){try{await apiRequest(`/admin/requests/${r.id}/review`,{method:'PATCH',body:JSON.stringify({status})});await load();}catch(e){Alert.alert('Could not review request',e.message);}}
  return <View style={styles.page}><Header title="Administration" onBack={()=>go('dashboard')} onHome={()=>go('dashboard')}/>
    <ScrollView contentContainerStyle={styles.pageContent}>
      {overview&&<Card><Text style={styles.cardTitle}>System overview</Text><Text style={styles.muted}>Users: {overview.users?.total||0} • Donors: {overview.users?.donors||0} • Hospitals: {overview.users?.hospitals||0}</Text>
        <Text style={styles.muted}>Requests: {overview.requests?.total||0} • Open: {overview.requests?.open_requests||0} • Pending review: {overview.requests?.pending_review||0}</Text></Card>}
      <View style={styles.buttonRow}><Button small title="Requests" secondary={tab!=='requests'} onPress={()=>setTab('requests')}/><Button small title="Users" secondary={tab!=='users'} onPress={()=>setTab('users')}/></View>
      <Button small title="Refresh" secondary onPress={load}/>
      {busy?<ActivityIndicator color={colors.primary}/>:tab==='requests'?requests.map(r=><Card key={String(r.id)}>
        <Text style={styles.cardTitle}>{r.facility_name}</Text><Text style={styles.muted}>{r.hospital_name} • {r.blood_group} • {r.units} units • {r.urgency}</Text>
        <Text style={styles.status}>Review: {r.approval_status} • Lifecycle: {r.status}</Text>
        {r.approval_status==='pending'&&<View style={styles.buttonRow}><Button small title="Approve" onPress={()=>review(r,'approved')}/><Button small title="Reject" secondary onPress={()=>review(r,'rejected')}/></View>}
      </Card>):users.map(u=><Card key={String(u.id)}>
        <Text style={styles.cardTitle}>{u.name}</Text><Text style={styles.muted}>{u.email} • {u.role}</Text>
        <Text style={styles.status}>Account: {u.account_status}</Text>
        <View style={styles.buttonRow}>{u.account_status!=='approved'&&<Button small title="Approve" onPress={()=>userStatus(u,'approved')}/>}
          {u.account_status!=='suspended'&&u.role!=='admin'&&<Button small title="Suspend" secondary onPress={()=>userStatus(u,'suspended')}/>}
          {u.account_status==='suspended'&&<Button small title="Reject" secondary onPress={()=>userStatus(u,'rejected')}/>}</View>
      </Card>)}
      <Text style={styles.disclaimer}>Admin actions are recorded in the audit log. Use account suspension carefully; this dashboard is an educational prototype and does not replace verified institutional governance.</Text>
    </ScrollView></View>;
}
function MainApp(){
  const [screen,setScreen]=useState('welcome'),[user,setUser]=useState(null),[editRequest,setEditRequest]=useState(null),[checking,setChecking]=useState(true);
  const go=(next,payload=null)=>{if(next==='editRequest')setEditRequest(payload);setScreen(next);};
  async function logout(){await SecureStore.deleteItemAsync('lifelink_token');setUser(null);setScreen('welcome');}
  useEffect(()=>{(async()=>{try{const token=await SecureStore.getItemAsync('lifelink_token');if(token){const d=await apiRequest('/auth/me');setUser(d.user);setScreen(d.user.role==='admin'?'admin':'dashboard');}}catch(e){await SecureStore.deleteItemAsync('lifelink_token');}finally{setChecking(false);}})();},[]);
  if(checking)return <View style={styles.loading}><ActivityIndicator size="large" color={colors.primary}/><Text style={styles.muted}>Loading LifeLink…</Text></View>;
  return <SafeAreaView style={styles.safe} edges={['top','left','right','bottom']}><StatusBar style="dark"/>
    {screen==='welcome'&&<Welcome go={go}/>}
    {(screen==='login'||screen==='register')&&<AuthScreen mode={screen} go={go} onAuthenticated={u=>{setUser(u);setScreen(u.role==='admin'?'admin':'dashboard');}}/>}
    {screen==='dashboard'&&user&&<Dashboard user={user} go={go} logout={logout}/>}
    {screen==='request'&&<RequestForm go={go} onSaved={()=>setScreen('dashboard')}/>}
    {screen==='editRequest'&&<RequestForm go={go} request={editRequest} onSaved={()=>setScreen('dashboard')}/>}
    {screen==='profile'&&user&&<Profile user={user} setUser={setUser} go={go}/>}
    {screen==='admin'&&user?.role==='admin'&&<AdminDashboard go={go}/>}
  </SafeAreaView>;
}
export default function App(){return <SafeAreaProvider><MainApp/></SafeAreaProvider>;}

const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:colors.background},loading:{flex:1,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:colors.background},
 welcome:{flex:1,backgroundColor:colors.navy,alignItems:'center',justifyContent:'center',padding:26},
 logo:{width:68,height:68,borderRadius:22,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center',marginBottom:16},
 logoText:{fontSize:34,color:'#fff'},brand:{fontSize:42,fontWeight:'900',color:'#fff'},welcomeSubtitle:{fontSize:17,color:'#fff',textAlign:'center',marginTop:12},
 welcomeBody:{color:'#D5DCE7',fontSize:14,marginTop:14,textAlign:'center'},button:{backgroundColor:colors.primary,minHeight:46,borderRadius:11,alignItems:'center',justifyContent:'center',padding:12,marginTop:10,flex:1},
 secondary:{backgroundColor:colors.navy},buttonText:{color:'#fff',fontWeight:'800',fontSize:13,textAlign:'center'},smallButton:{minHeight:38,paddingHorizontal:9,marginTop:8},disabled:{opacity:.5},
 page:{flex:1,backgroundColor:colors.background},header:{paddingHorizontal:20,paddingTop:10,paddingBottom:12},headerRow:{flexDirection:'row',justifyContent:'space-between'},heading:{fontSize:25,fontWeight:'900',color:colors.text,marginTop:8},
 link:{color:colors.primary,fontWeight:'800',paddingVertical:7},pageContent:{paddingHorizontal:18,paddingBottom:30},formScreen:{padding:20,paddingBottom:40},
 field:{marginTop:14},label:{fontSize:13,fontWeight:'800',color:colors.text,marginTop:10,marginBottom:7},input:{backgroundColor:'#fff',borderWidth:1,borderColor:colors.border,borderRadius:10,paddingHorizontal:12,paddingVertical:12,fontSize:14,color:colors.text},
 multiline:{minHeight:70,textAlignVertical:'top'},muted:{color:colors.muted,fontSize:12,lineHeight:18},card:{backgroundColor:'#fff',borderRadius:15,padding:15,borderWidth:1,borderColor:colors.border,marginTop:10,marginBottom:8},
 cardTitle:{fontSize:15,fontWeight:'900',color:colors.text,marginBottom:5},bloodChip:{alignSelf:'flex-start',marginTop:10,backgroundColor:'#FCE8E8',color:colors.primary,paddingHorizontal:11,paddingVertical:6,borderRadius:16,fontWeight:'900',overflow:'hidden'},
 rowBetween:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},status:{fontWeight:'800',fontSize:12,color:colors.navy,marginTop:8},sectionTitle:{fontSize:17,fontWeight:'900',color:colors.text,marginTop:14,marginBottom:5},
 urgency:{color:colors.primary,fontWeight:'900',textTransform:'capitalize'},choices:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:5,marginBottom:8},choice:{borderWidth:1,borderColor:colors.border,borderRadius:9,paddingVertical:10,paddingHorizontal:12,backgroundColor:'#fff'},choiceActive:{backgroundColor:colors.primary,borderColor:colors.primary},choiceText:{color:colors.text,fontWeight:'700',fontSize:12,textTransform:'capitalize'},choiceTextActive:{color:'#fff'},
 buttonRow:{flexDirection:'row',gap:8,marginTop:4},responsePanel:{marginTop:12,borderTopWidth:1,borderTopColor:colors.border,paddingTop:8},donorRow:{borderBottomWidth:1,borderBottomColor:colors.border,paddingVertical:10},disclaimer:{fontSize:11,lineHeight:17,color:colors.muted,marginVertical:15}
});
