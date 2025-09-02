CREATE TABLE doctors(
id SERIAL PRIMARY KEY,
user_id integer REFERENCES users(id) ON DELETE CASCADE,
specialty VARCHAR(100),
name VARCHAR(100) NOT NULL,
last_name VARCHAR(100) NOT NULL
);
CREATE TABLE appointments(
id SERIAL PRIMARY KEY,
doctor_id integer REFERENCES doctors(id) ON DELETE CASCADE,
patient_id integer REFERENCES users(id) ON DELETE CASCADE,
appointment_time TIMESTAMP NOT NULL,
status VARCHAR(20) check (status IN ('pending', 'completed', 'canceled')) NOT NULL DEFAULT 'pending'
);