class Student {
    constructor(name, className, subject) {
        this.name = name;
        this.className = className;
        this.subject = subject;
        this.id = this.generateId();
    }

    generateId() {
        return 'student_' + Math.random().toString(36).substr(2, 9);
    }

    toString() {
        return `${this.name} (${this.className}, ${this.subject})`;
    }
}

class Classroom {
    constructor(name, rows, cols) {
        this.name = name;
        this.rows = parseInt(rows);
        this.cols = parseInt(cols);
        this.capacity = this.rows * this.cols;
        this.seats = this.initializeSeats();
    }

    initializeSeats() {
        const seats = [];
        for (let r = 0; r < this.rows; r++) {
            const row = [];
            for (let c = 0; c < this.cols; c++) {
                row.push({
                    row: r,
                    col: c,
                    student: null,
                    isOccupied: false
                });
            }
            seats.push(row);
        }
        return seats;
    }

    assignStudent(row, col, student) {
        if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
            if (!this.seats[row][col].isOccupied) {
                this.seats[row][col].student = student;
                this.seats[row][col].isOccupied = true;
                return true;
            }
        }
        return false;
    }

    getAvailableSeats() {
        const available = [];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (!this.seats[r][c].isOccupied) {
                    available.push({ row: r, col: c });
                }
            }
        }
        return available;
    }

    getOccupiedSeats() {
        const occupied = [];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.seats[r][c].isOccupied) {
                    occupied.push(this.seats[r][c]);
                }
            }
        }
        return occupied;
    }

    getAdjacentSeats(row, col) {
        const adjacent = [];
        const directions = [
            [-1, 0], [1, 0], [0, -1], [0, 1],
            [-1, -1], [-1, 1], [1, -1], [1, 1]
        ];

        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;
            if (newRow >= 0 && newRow < this.rows && newCol >= 0 && newCol < this.cols) {
                adjacent.push(this.seats[newRow][newCol]);
            }
        }
        return adjacent;
    }

    getClassDistribution() {
        const distribution = {};
        for (const seat of this.getOccupiedSeats()) {
            const className = seat.student.className;
            distribution[className] = (distribution[className] || 0) + 1;
        }
        return distribution;
    }

    getSubjectDistribution() {
        const distribution = {};
        for (const seat of this.getOccupiedSeats()) {
            const subject = seat.student.subject;
            distribution[subject] = (distribution[subject] || 0) + 1;
        }
        return distribution;
    }
}

class ExamScheduler {
    constructor() {
        this.students = [];
        this.classrooms = [];
        this.results = null;
    }

    addStudent(student) {
        if (student instanceof Student) {
            this.students.push(student);
            return true;
        }
        return false;
    }

    addClassroom(classroom) {
        if (classroom instanceof Classroom) {
            this.classrooms.push(classroom);
            return true;
        }
        return false;
    }

    parseStudents(text) {
        const lines = text.trim().split('\n');
        this.students = [];

        for (const line of lines) {
            if (line.trim()) {
                const parts = line.split(',');
                if (parts.length >= 3) {
                    const name = parts[0].trim();
                    const className = parts[1].trim();
                    const subject = parts[2].trim();
                    this.addStudent(new Student(name, className, subject));
                }
            }
        }

        return this.students.length;
    }

    getTotalCapacity() {
        return this.classrooms.reduce((sum, classroom) => sum + classroom.capacity, 0);
    }

    validateInput() {
        const errors = [];
        const warnings = [];

        if (this.students.length === 0) {
            errors.push('未添加任何学生');
        }

        if (this.classrooms.length === 0) {
            errors.push('未添加任何教室');
        }

        const totalCapacity = this.getTotalCapacity();
        if (totalCapacity < this.students.length) {
            warnings.push({
                type: 'capacity_insufficient',
                message: `教室容量不足！总座位数: ${totalCapacity}，学生数: ${this.students.length}`,
                totalCapacity: totalCapacity,
                totalStudents: this.students.length,
                shortage: this.students.length - totalCapacity
            });
        }

        return {
            errors: errors,
            warnings: warnings,
            hasErrors: errors.length > 0,
            hasWarnings: warnings.length > 0
        };
    }
}

const sampleData = {
    students: [
        { name: '张三', class: '高一(1)班', subject: '数学' },
        { name: '李四', class: '高一(1)班', subject: '数学' },
        { name: '王五', class: '高一(1)班', subject: '数学' },
        { name: '赵六', class: '高一(1)班', subject: '数学' },
        { name: '钱七', class: '高一(1)班', subject: '数学' },
        { name: '孙八', class: '高一(1)班', subject: '语文' },
        { name: '周九', class: '高一(1)班', subject: '语文' },
        { name: '吴十', class: '高一(1)班', subject: '语文' },
        { name: '郑一', class: '高一(2)班', subject: '数学' },
        { name: '王二', class: '高一(2)班', subject: '数学' },
        { name: '冯三', class: '高一(2)班', subject: '数学' },
        { name: '陈四', class: '高一(2)班', subject: '数学' },
        { name: '褚五', class: '高一(2)班', subject: '英语' },
        { name: '卫六', class: '高一(2)班', subject: '英语' },
        { name: '蒋七', class: '高一(2)班', subject: '英语' },
        { name: '沈八', class: '高一(3)班', subject: '数学' },
        { name: '韩九', class: '高一(3)班', subject: '数学' },
        { name: '杨十', class: '高一(3)班', subject: '数学' },
        { name: '朱一', class: '高一(3)班', subject: '语文' },
        { name: '秦二', class: '高一(3)班', subject: '语文' },
        { name: '尤三', class: '高一(3)班', subject: '英语' },
        { name: '许四', class: '高一(3)班', subject: '英语' },
        { name: '何五', class: '高一(4)班', subject: '数学' },
        { name: '吕六', class: '高一(4)班', subject: '数学' },
        { name: '施七', class: '高一(4)班', subject: '语文' },
        { name: '张八', class: '高一(4)班', subject: '语文' },
        { name: '孔九', class: '高一(4)班', subject: '英语' },
        { name: '曹十', class: '高一(4)班', subject: '英语' },
        { name: '严一', class: '高一(5)班', subject: '数学' },
        { name: '华二', class: '高一(5)班', subject: '数学' },
        { name: '金三', class: '高一(5)班', subject: '语文' },
        { name: '魏四', class: '高一(5)班', subject: '语文' },
        { name: '陶五', class: '高一(5)班', subject: '英语' },
        { name: '姜六', class: '高一(5)班', subject: '英语' }
    ],
    classrooms: [
        { name: '第一考场', rows: 8, cols: 8 },
        { name: '第二考场', rows: 6, cols: 8 }
    ]
};

function getSampleStudentsText() {
    return sampleData.students.map(s => `${s.name},${s.class},${s.subject}`).join('\n');
}

function getSampleClassrooms() {
    return [...sampleData.classrooms];
}

const sampleDataInsufficientCapacity = (function() {
    const surnames = ['赵', '钱', '孙', '李', '周', '吴', '郑', '王', '冯', '陈', '褚', '卫', '蒋', '沈', '韩', '杨', '朱', '秦', '尤', '许', '何', '吕', '施', '张', '孔', '曹', '严', '华', '金', '魏', '陶', '姜', '戚', '谢', '邹', '喻', '柏', '水', '窦', '章', '云', '苏', '潘', '葛', '奚', '范', '彭', '郎'];
    const names = ['明', '华', '伟', '强', '磊', '洋', '勇', '艳', '杰', '军', '峰', '婷', '敏', '静', '丽', '辉', '鹏', '超', '秀', '娟', '英', '芳', '燕', '玲', '桂', '娣', '红', '春', '梅', '兰', '菊', '竹', '凤', '云', '雷', '雨', '雪', '冰', '海', '涛', '波', '江', '河', '湖', '山', '石', '林', '森', '木'];
    const classes = [];
    for (let i = 1; i <= 10; i++) {
        classes.push(`高一(${i})班`);
    }
    const subjects = ['数学', '语文', '英语'];
    const students = [];
    let studentIndex = 0;

    for (let i = 0; i < 150; i++) {
        const surname = surnames[i % surnames.length];
        const name = names[Math.floor(i / surnames.length) % names.length];
        const fullName = surname + name + (i > 50 ? (i % 10) : '');
        const className = classes[i % classes.length];
        const subject = subjects[i % subjects.length];
        students.push({ name: fullName, class: className, subject: subject });
    }

    return {
        students: students,
        classrooms: [
            { name: '第一考场', rows: 8, cols: 8 },
            { name: '第二考场', rows: 6, cols: 8 }
        ]
    };
})();

function getInsufficientCapacitySampleText() {
    return sampleDataInsufficientCapacity.students.map(s => `${s.name},${s.class},${s.subject}`).join('\n');
}

function getInsufficientCapacitySampleClassrooms() {
    return [...sampleDataInsufficientCapacity.classrooms];
}

