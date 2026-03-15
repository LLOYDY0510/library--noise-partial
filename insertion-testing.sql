START TRANSACTION;
INSERT INTO users VALUES
  ('U-001', 'Johnlloyd P.',     'admin@library.edu', 'admin123', 'Administrator',   'active', '2025-03-12 08:00:00', '2025-01-01'),
  ('U-002', 'James Anticamars', 'james@library.edu', 'james123', 'Library Manager', 'active', '2025-03-12 07:45:00', '2025-01-05'),
  ('U-003', 'Dimavier',         'staff@library.edu', 'staff123', 'Library Staff',   'active', '2025-03-12 07:30:00', '2025-01-10');

  INSERT INTO zones VALUES
  ('Z-001', 'Reading AREA',  '1F', 80, 45, 28.0, 40, 60, 'SNS-001', 'active', 'Main reading area on the ground floor.'),
  ('Z-002', 'Study AREA',    '2F', 20, 18, 52.0, 40, 60, 'SNS-002', 'active', 'Private study room for small groups.'),
  ('Z-003', 'Computer AREA', '1F', 40, 12, 18.0, 35, 55, 'SNS-003', 'active', 'Computer laboratory section.');

  INSERT INTO alerts VALUES
  ('A-001', 'Z-003', 'Computer AREA', 71.0, 'warning',  'Noise exceeded threshold', 'active',   '2025-03-12 10:42:00', NULL,    NULL,                  0),
  ('A-002', 'Z-002', 'Study AREA',    58.0, 'warning',  'Approaching noise limit',  'active',   '2025-03-12 10:31:00', NULL,    NULL,                  0),
  ('A-003', 'Z-001', 'Reading AREA',  32.0, 'warning',  'Noise normalized',         'resolved', '2025-03-12 09:55:00', 'U-001', '2025-03-12 10:00:00', 0);

  INSERT INTO alert_messages VALUES
  ('M-001', 'A-002', 'U-001', 'Johnlloyd P.', 'Administrator', 'Please monitor this zone closely. Students have exams today.', 0, '2025-03-12 10:45:00');

  INSERT INTO reports VALUES
  ('R-001', 'Daily Noise Report',     'U-002', 'James Anticamars', 'Library Manager', 'All zones within acceptable range in the morning.', 0, NULL,                  NULL,                  '2025-03-12 09:00:00'),
  ('R-002', 'Weekly Summary Report',  'U-002', 'James Anticamars', 'Library Manager', 'Study AREA had 3 violations this week.',             1, '2025-03-11 16:30:00', '2025-03-12 08:05:00', '2025-03-11 16:30:00'),
  ('R-003', 'Alert Frequency Report', 'U-001', 'Johnlloyd P.',     'Administrator',   'Generated for records.',                             0, NULL,                  NULL,                  '2025-03-11 11:00:00');

  INSERT INTO notifications VALUES
  ('N-001', 'report', 'New Report from Manager', 'James Anticamars sent: Weekly Summary Report', 'U-002', 'James Anticamars', 'R-002', 1, '2025-03-11 16:30:00');
