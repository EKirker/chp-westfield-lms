-- Migration 0002: track which announcements each user has read, so the Home page can show
-- "2 new" next to a course's Announcements link.

CREATE TABLE announcement_read (
  announcement_id INT NOT NULL,
  user_id INT NOT NULL,
  read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (announcement_id, user_id),
  FOREIGN KEY (announcement_id) REFERENCES announcement(announcement_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES user_account(user_id)
);

CREATE INDEX idx_announcement_read_user ON announcement_read(user_id);
