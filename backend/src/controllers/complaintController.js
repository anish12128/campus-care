const complaintService = require('../services/complaintService');

async function createComplaint(req, res, next) {
  try {
    const complaint = await complaintService.createComplaint(req.user.id, req.body);
    res.status(201).json({
      success: true,
      message: `Complaint ${complaint.complaint_id} submitted successfully.`,
      data: {
        complaint,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getComplaints(req, res, next) {
  try {
    const { search, category, status, urgency } = req.query;
    const complaints = await complaintService.getComplaints(req.user, {
      search,
      category,
      status,
      urgency,
    });
    res.status(200).json({
      success: true,
      data: {
        complaints,
        count: complaints.length,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getComplaintById(req, res, next) {
  try {
    const complaint = await complaintService.getComplaintById(req.user, req.params.id);
    res.status(200).json({
      success: true,
      data: {
        complaint,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function updateComplaintStatus(req, res, next) {
  try {
    const complaint = await complaintService.updateComplaintStatus(
      req.user,
      req.params.id,
      req.body
    );
    res.status(200).json({
      success: true,
      message: `Complaint ${complaint.complaint_id} updated to ${complaint.status}.`,
      data: {
        complaint,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createComplaint,
  getComplaints,
  getComplaintById,
  updateComplaintStatus,
};
