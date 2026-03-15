CREATE DATABASE noise_monitoring;
use noise_monitoring;

  CREATE TABLE users (
  id          VARCHAR(10)   NOT NULL,
  name        VARCHAR(100)  NOT NULL,
  email       VARCHAR(150)  NOT NULL UNIQUE,
  password    VARCHAR(255)  NOT NULL,
  role        ENUM('Administrator', 'Library Manager', 'Library Staff')
                            NOT NULL DEFAULT 'Library Staff',
  status      ENUM('active', 'inactive')
                            NOT NULL DEFAULT 'active',
  last_login  DATETIME          NULL,
  created_at  DATE          NOT NULL DEFAULT (CURRENT_DATE),
 
  PRIMARY KEY (id)
);

CREATE TABLE zones (
  id              VARCHAR(10)   NOT NULL,
  name            VARCHAR(100)  NOT NULL,
  floor           VARCHAR(10)   NOT NULL,
  capacity        INT           NOT NULL DEFAULT 0,
  occupied        INT           NOT NULL DEFAULT 0,
  current_level   DECIMAL(5,1)  NOT NULL DEFAULT 0.0,
  warn_threshold  INT           NOT NULL DEFAULT 40,
  crit_threshold  INT           NOT NULL DEFAULT 60,
  sensor_id       VARCHAR(20)       NULL,
  status          ENUM('active', 'inactive')
                                NOT NULL DEFAULT 'active',
  description     TEXT              NULL,
 
  PRIMARY KEY (id)
);

CREATE TABLE alerts (
  id            VARCHAR(20)   NOT NULL,
  zone_id       VARCHAR(10)   NOT NULL,
  zone_name     VARCHAR(100)  NOT NULL,
  noise_level   DECIMAL(5,1)  NOT NULL,
  alert_type    ENUM('warning', 'critical', 'info')
                              NOT NULL DEFAULT 'warning',
  message       VARCHAR(255)  NOT NULL,
  status        ENUM('active', 'resolved')
                              NOT NULL DEFAULT 'active',
  triggered_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_by   VARCHAR(10)       NULL,
  resolved_at   DATETIME          NULL,
  sent_to_admin TINYINT(1)    NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  FOREIGN KEY (zone_id)     REFERENCES zones(id),
  FOREIGN KEY (resolved_by) REFERENCES users(id)
);

CREATE TABLE alert_messages (
  id          VARCHAR(20)   NOT NULL,
  alert_id    VARCHAR(20)   NOT NULL,
  user_id     VARCHAR(10)   NOT NULL,
  sender_name VARCHAR(100)  NOT NULL,
  sender_role VARCHAR(50)   NOT NULL,
  message     TEXT          NOT NULL,
  is_system   TINYINT(1)    NOT NULL DEFAULT 0,
  sent_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
 
  PRIMARY KEY (id),
  FOREIGN KEY (alert_id) REFERENCES alerts(id),
  FOREIGN KEY (user_id)  REFERENCES users(id)
);

CREATE TABLE reports (
  id              VARCHAR(20)   NOT NULL,
  report_type     VARCHAR(100)  NOT NULL,
  generated_by    VARCHAR(10)   NOT NULL,
  generator_name  VARCHAR(100)  NOT NULL,
  generator_role  VARCHAR(50)   NOT NULL,
  notes           TEXT              NULL,
  sent_to_admin   TINYINT(1)    NOT NULL DEFAULT 0,
  sent_at         DATETIME          NULL,
  admin_read_at   DATETIME          NULL,
  generated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
 
  PRIMARY KEY (id),
 
 
  FOREIGN KEY (generated_by) REFERENCES users(id)
);
 
CREATE TABLE notifications (
  id          VARCHAR(20)   NOT NULL,
  type        VARCHAR(50)   NOT NULL,
  title       VARCHAR(150)  NOT NULL,
  message     VARCHAR(255)  NOT NULL,
  from_user   VARCHAR(10)       NULL,
  from_name   VARCHAR(100)  NOT NULL,
  report_id   VARCHAR(20)       NULL,
  is_read     TINYINT(1)    NOT NULL DEFAULT 0,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
 
  PRIMARY KEY (id),
 
  FOREIGN KEY (from_user)  REFERENCES users(id),
  FOREIGN KEY (report_id)  REFERENCES reports(id)
);