class Assignment {
  constructor(assignmentName) {
    this.assignmentName = assignmentName;
    this.status = "released";
    this._grade = null;
  }

  setGrade(grade) {
    this._grade = grade;
    if (grade > 50) {
      this.status = "pass";
    } else {
      this.status = "fail";
    }
  }

  getGrade() {
    return this._grade;
  }
}

class Observer {
  notify(studentName, assignmentName, status) {
    let message;
    if (status === "released") {
      message = `Observer → ${studentName}, ${assignmentName} has been released.`;
    } else if (status === "working") {
      message = `Observer → ${studentName} is working on ${assignmentName}.`;
    } else if (status === "submitted") {
      message = `Observer → ${studentName} has submitted ${assignmentName}.`;
    } else if (status === "pass") {
      message = `Observer → ${studentName} has passed ${assignmentName}`;
    } else if (status === "fail") {
      message = `Observer → ${studentName} has failed ${assignmentName}`;
    } else if (status === "final reminder") {
      message = `Observer → ${studentName}, final reminder for ${assignmentName}.`;
    } else {
      message = `Observer → ${studentName}, ${assignmentName} status: ${status}.`;
    }
    console.log(message);
  }
}

class Student {
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.assignmentStatuses = [];
    this.overallGrade = null;
    this.observer = observer;
    this._workTimers = {};
  }

  setFullName(fullName) {
    this.fullName = fullName;
  }

  setEmail(email) {
    this.email = email;
  }

  _findAssignment(assignmentName) {
    return this.assignmentStatuses.find(
      (a) => a.assignmentName === assignmentName
    );
  }

  _notifyObserver(assignmentName, status) {
    if (this.observer && typeof this.observer.notify === "function") {
      this.observer.notify(this.fullName, assignmentName, status);
    }
  }

  _recalculateOverallGrade() {
    const graded = this.assignmentStatuses.filter(
      (a) => typeof a.getGrade() === "number"
    );
    if (graded.length === 0) {
      this.overallGrade = null;
      return;
    }
    const sum = graded.reduce((acc, a) => acc + a.getGrade(), 0);
    this.overallGrade = sum / graded.length;
  }

  updateAssignmentStatus(assignmentName, grade) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
      this._notifyObserver(assignmentName, "released");
    }
    if (typeof grade === "number") {
      assignment.setGrade(grade);
      this._recalculateOverallGrade();
      this._notifyObserver(assignmentName, assignment.status);
    }
    return assignment;
  }

  getAssignmentStatus(assignmentName) {
    const assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      return "Hasn't been assigned";
    }
    return assignment.status;
  }

  startWorking(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
      this._notifyObserver(assignmentName, "released");
    }
    assignment.status = "working";
    this._notifyObserver(assignmentName, "working");
    if (this._workTimers[assignmentName]) {
      clearTimeout(this._workTimers[assignmentName]);
    }
    const timeoutId = setTimeout(() => {
      const current = this._findAssignment(assignmentName);
      if (!current) return;
      if (current.status === "working") {
        this.submitAssignment(assignmentName);
      }
      delete this._workTimers[assignmentName];
    }, 500);
    this._workTimers[assignmentName] = timeoutId;
  }

  submitAssignment(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
      this._notifyObserver(assignmentName, "released");
    }
    if (
      assignment.status === "submitted" ||
      assignment.status === "pass" ||
      assignment.status === "fail"
    ) {
      return;
    }
    assignment.status = "submitted";
    this._notifyObserver(assignmentName, "submitted");
    if (this._workTimers[assignmentName]) {
      clearTimeout(this._workTimers[assignmentName]);
      delete this._workTimers[assignmentName];
    }
    setTimeout(() => {
      const current = this._findAssignment(assignmentName);
      if (!current) return;
      if (typeof current.getGrade() === "number") return;
      const grade = Math.floor(Math.random() * 101);
      current.setGrade(grade);
      this._recalculateOverallGrade();
      this._notifyObserver(assignmentName, current.status);
    }, 500);
  }

  handleReminder(assignmentName) {
    let assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
      this._notifyObserver(assignmentName, "released");
    }
    if (assignment.status === "pass" || assignment.status === "fail") {
      return;
    }
    const previousStatus = assignment.status;
    assignment.status = "final reminder";
    this._notifyObserver(assignmentName, "final reminder");
    if (previousStatus !== "submitted") {
      this.submitAssignment(assignmentName);
    }
  }

  getGrade() {
    this._recalculateOverallGrade();
    return this.overallGrade;
  }
}

class ClassList {
  constructor(observer) {
    this.students = [];
    this.observer = observer;
  }

  addStudent(student) {
    this.students.push(student);
    console.log(`${student.fullName} has been added to the classlist.`);
  }

  removeStudent(student) {
    this.students = this.students.filter((s) => s !== student);
  }

  findStudentByName(fullName) {
    return this.students.find((s) => s.fullName === fullName);
  }

  findOutstandingAssignments(assignmentName) {
    const result = [];
    if (assignmentName) {
      this.students.forEach((student) => {
        const status = student.getAssignmentStatus(assignmentName);
        if (
          status !== "Hasn't been assigned" &&
          status !== "submitted" &&
          status !== "pass" &&
          status !== "fail"
        ) {
          result.push(student.fullName);
        }
      });
    } else {
      this.students.forEach((student) => {
        const hasOutstanding = student.assignmentStatuses.some((a) => {
          return (
            a.status === "released" ||
            a.status === "working" ||
            a.status === "final reminder"
          );
        });
        if (hasOutstanding) {
          result.push(student.fullName);
        }
      });
    }
    return result;
  }

  releaseAssignmentsParallel(assignmentNames) {
    const promises = [];
    for (const assignmentName of assignmentNames) {
      for (const student of this.students) {
        const p = new Promise((resolve) => {
          setTimeout(() => {
            student.updateAssignmentStatus(assignmentName);
            resolve();
          }, 0);
        });
        promises.push(p);
      }
    }
    return Promise.all(promises);
  }

  sendReminder(assignmentName) {
    this.students.forEach((student) => {
      const status = student.getAssignmentStatus(assignmentName);
      if (
        status === "Hasn't been assigned" ||
        status === "pass" ||
        status === "fail"
      ) {
        return;
      }
      student.handleReminder(assignmentName);
    });
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { Assignment, Observer, Student, ClassList };
}