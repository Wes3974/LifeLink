const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();
const groups = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const urgencies = ['routine','high','urgent'];
const validId = value => Number.isSafeInteger(Number(value)) && Number(value) > 0;

async function ownedRequest(requestId, userId) {
  const [rows] = await pool.execute('SELECT * FROM blood_requests WHERE id=? AND created_by=?', [requestId, userId]);
  return rows[0];
}

// Donors see approved open requests; hospitals see all of their own requests.
router.get('/', requireAuth, async (req, res, next) => {
  try {
    let sql = `SELECT r.id,r.created_by,r.facility_name,r.blood_group,r.units,r.urgency,r.status,
      r.approval_status,r.created_at,r.updated_at FROM blood_requests r`;
    let params = [];
    if (req.user.role === 'donor') {
      sql += ` WHERE r.status='open' AND r.approval_status='approved'`;
    } else if (req.user.role === 'hospital') {
      sql += ` WHERE r.created_by=?`; params.push(req.user.id);
    } else {
      return res.status(403).json({ message: 'Administrators use the administration dashboard.' });
    }
    sql += ` ORDER BY FIELD(r.urgency,'urgent','high','routine'),r.created_at DESC LIMIT 150`;
    const [rows] = await pool.execute(sql, params);
    res.json({ requests: rows });
  } catch (error) { next(error); }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'hospital') return res.status(403).json({ message: 'Only hospital accounts can create requests.' });
    const { facilityName, bloodGroup, units, urgency } = req.body;
    const quantity = Number(units);
    if (!String(facilityName || '').trim() || !groups.includes(bloodGroup) ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 20 || !urgencies.includes(urgency)) {
      return res.status(400).json({ message: 'Check facility, blood group, units (1–20) and urgency.' });
    }
    const [result] = await pool.execute(
      `INSERT INTO blood_requests (created_by,facility_name,blood_group,units,urgency,approval_status)
       VALUES (?,?,?,?,?,'pending')`,
      [req.user.id,String(facilityName).trim(),bloodGroup,quantity,urgency]
    );
    res.status(201).json({ requestId: result.insertId, message: 'Blood request created.' });
  } catch (error) { next(error); }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'hospital') return res.status(403).json({ message: 'Only hospitals can manage their requests.' });
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid request ID.' });
    const request = await ownedRequest(Number(req.params.id), req.user.id);
    if (!request) return res.status(404).json({ message: 'Request not found.' });
    const allowed = ['facilityName','bloodGroup','units','urgency','status'];
    const updates=[], values=[];
    for (const key of allowed) {
      if (!Object.prototype.hasOwnProperty.call(req.body,key)) continue;
      const value=req.body[key];
      if (key==='facilityName') {
        if (!String(value||'').trim()) return res.status(400).json({message:'Facility name is required.'});
        updates.push('facility_name=?'); values.push(String(value).trim());
      } else if (key==='bloodGroup') {
        if (!groups.includes(value)) return res.status(400).json({message:'Invalid blood group.'});
        updates.push('blood_group=?'); values.push(value);
      } else if (key==='units') {
        const n=Number(value); if(!Number.isInteger(n)||n<1||n>20) return res.status(400).json({message:'Units must be 1–20.'});
        updates.push('units=?'); values.push(n);
      } else if (key==='urgency') {
        if(!urgencies.includes(value)) return res.status(400).json({message:'Invalid urgency.'});
        updates.push('urgency=?'); values.push(value);
      } else if (key==='status') {
        if(!['open','in_progress','fulfilled','cancelled'].includes(value)) return res.status(400).json({message:'Invalid request status.'});
        updates.push('status=?'); values.push(value);
      }
    }
    if (!updates.length) return res.status(400).json({message:'No valid changes supplied.'});
    values.push(request.id,req.user.id);
    await pool.execute(`UPDATE blood_requests SET ${updates.join(',')} WHERE id=? AND created_by=?`,values);
    res.json({message:'Request updated.'});
  } catch(error){next(error);}
});

router.post('/:id/responses', requireAuth, async (req,res,next)=>{
  try{
    if(req.user.role!=='donor') return res.status(403).json({message:'Only donors can respond.'});
    if(!validId(req.params.id)) return res.status(400).json({message:'Invalid request ID.'});
    const status=req.body.responseStatus;
    if(!['available','unavailable'].includes(status)) return res.status(400).json({message:'Response must be available or unavailable.'});
    const [requests]=await pool.execute(`SELECT id FROM blood_requests WHERE id=? AND status='open' AND approval_status='approved'`,[req.params.id]);
    if(!requests.length) return res.status(404).json({message:'This request is not currently available.'});
    await pool.execute(
      `INSERT INTO request_responses (request_id,responder_id,responder_type,response_status)
       VALUES (?,?,'donor',?) ON DUPLICATE KEY UPDATE response_status=VALUES(response_status),created_at=CURRENT_TIMESTAMP`,
      [req.params.id,req.user.id,status]
    );
    res.json({message:'Your response has been recorded.',responseStatus:status});
  }catch(error){next(error);}
});

// Donor's own response history.
router.get('/my/responses', requireAuth, async(req,res,next)=>{
  try{
    if(req.user.role!=='donor') return res.status(403).json({message:'Donor access only.'});
    const [rows]=await pool.execute(
      `SELECT rr.id,rr.request_id,rr.response_status,rr.created_at,r.facility_name,r.blood_group,r.status AS request_status
       FROM request_responses rr JOIN blood_requests r ON r.id=rr.request_id
       WHERE rr.responder_id=? ORDER BY rr.created_at DESC LIMIT 100`,[req.user.id]);
    res.json({responses:rows});
  }catch(error){next(error);}
});

// Hospital views responders to its own request, including decisions.
router.get('/:id/responses', requireAuth, async(req,res,next)=>{
  try{
    if(req.user.role!=='hospital') return res.status(403).json({message:'Only hospitals can view donor responses.'});
    if(!validId(req.params.id)) return res.status(400).json({message:'Invalid request ID.'});
    const request=await ownedRequest(Number(req.params.id),req.user.id);
    if(!request) return res.status(404).json({message:'Request not found.'});
    const [responses]=await pool.execute(
      `SELECT rr.id,rr.responder_id,rr.response_status,rr.created_at,u.name,u.blood_group,u.phone,
       u.location,u.last_donation_date AS lastDonationDate
       FROM request_responses rr JOIN users u ON u.id=rr.responder_id
       WHERE rr.request_id=? AND rr.response_status<>'unavailable'
       ORDER BY rr.created_at DESC`,[req.params.id]);
    res.json({responses});
  }catch(error){next(error);}
});

// Hospital accepts or declines an available donor response.
router.patch('/:id/responses/:responseId', requireAuth, async(req,res,next)=>{
  try{
    if(req.user.role!=='hospital') return res.status(403).json({message:'Only hospitals can decide on donor responses.'});
    if(!validId(req.params.id)||!validId(req.params.responseId)) return res.status(400).json({message:'Invalid ID.'});
    if(!['accepted','declined'].includes(req.body.responseStatus)) return res.status(400).json({message:'Choose accepted or declined.'});
    const request=await ownedRequest(Number(req.params.id),req.user.id);
    if(!request) return res.status(404).json({message:'Request not found.'});
    const [result]=await pool.execute(
      `UPDATE request_responses SET response_status=? WHERE id=? AND request_id=? AND response_status IN ('available','accepted','declined')`,
      [req.body.responseStatus,req.params.responseId,req.params.id]);
    if(!result.affectedRows) return res.status(404).json({message:'Available donor response not found.'});
    res.json({message:`Donor response ${req.body.responseStatus}.`});
  }catch(error){next(error);}
});

module.exports=router;
