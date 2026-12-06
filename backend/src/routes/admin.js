const express = require('express');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();
router.use(requireAuth, (req,res,next) => req.user.role==='admin' ? next() : res.status(403).json({message:'Administrator access required.'}));

async function audit(actorId, action, entityType, entityId, details={}) {
  await pool.execute(
    'INSERT INTO audit_logs (actor_id,action,entity_type,entity_id,details) VALUES (?,?,?,?,?)',
    [actorId,action,entityType,String(entityId),JSON.stringify(details)]
  );
}

router.get('/overview', async(req,res,next)=>{
  try{
    const [[users]]=await pool.query(`SELECT COUNT(*) total, SUM(role='donor') donors, SUM(role='hospital') hospitals,
      SUM(account_status='suspended') suspended FROM users`);
    const [[requests]]=await pool.query(`SELECT COUNT(*) total, SUM(status='open') open_requests,
      SUM(approval_status='pending') pending_review FROM blood_requests`);
    const [[responses]]=await pool.query(`SELECT COUNT(*) total FROM request_responses WHERE response_status='available'`);
    res.json({users,requests,responses});
  }catch(e){next(e);}
});
router.get('/users', async(req,res,next)=>{
  try{
    const [rows]=await pool.execute(`SELECT id,name,email,role,phone,blood_group,location,availability,account_status,created_at
      FROM users ORDER BY created_at DESC LIMIT 300`);
    res.json({users:rows});
  }catch(e){next(e);}
});
router.patch('/users/:id/status', async(req,res,next)=>{
  try{
    const id=Number(req.params.id), status=req.body.status;
    if(!Number.isSafeInteger(id)||id<1||!['approved','suspended','rejected'].includes(status)) return res.status(400).json({message:'Invalid user or account status.'});
    if(id===Number(req.user.id)) return res.status(400).json({message:'You cannot change your own administrator account status.'});
    const [result]=await pool.execute('UPDATE users SET account_status=? WHERE id=?',[status,id]);
    if(!result.affectedRows) return res.status(404).json({message:'User not found.'});
    await audit(req.user.id,'account_status_changed','user',id,{status});
    res.json({message:`Account ${status}.`});
  }catch(e){next(e);}
});
router.get('/requests', async(req,res,next)=>{
  try{
    const [rows]=await pool.query(`SELECT r.id,r.created_by,r.facility_name,r.blood_group,r.units,r.urgency,r.status,
      r.approval_status,r.created_at,u.name AS hospital_name FROM blood_requests r
      JOIN users u ON u.id=r.created_by ORDER BY (r.approval_status='pending') DESC,r.created_at DESC LIMIT 300`);
    res.json({requests:rows});
  }catch(e){next(e);}
});
router.patch('/requests/:id/review', async(req,res,next)=>{
  try{
    const id=Number(req.params.id), status=req.body.status;
    if(!Number.isSafeInteger(id)||id<1||!['approved','rejected'].includes(status)) return res.status(400).json({message:'Invalid request or review status.'});
    const [result]=await pool.execute('UPDATE blood_requests SET approval_status=? WHERE id=?',[status,id]);
    if(!result.affectedRows) return res.status(404).json({message:'Request not found.'});
    await audit(req.user.id,'request_reviewed','blood_request',id,{status});
    res.json({message:`Request ${status}.`});
  }catch(e){next(e);}
});
router.get('/audit', async(req,res,next)=>{
  try{
    const [rows]=await pool.query(`SELECT id,actor_id,action,entity_type,entity_id,details,created_at
      FROM audit_logs ORDER BY created_at DESC LIMIT 100`);
    res.json({logs:rows});
  }catch(e){next(e);}
});
module.exports=router;
