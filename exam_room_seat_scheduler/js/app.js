class App {
    constructor() {
        this.scheduler = new ExamScheduler();
        this.lastResult = null;
        this.validationReport = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateClassroomDeleteButtons();
    }

    bindEvents() {
        document.getElementById('btn-generate').addEventListener('click', () => {
            this.generateSchedule();
        });

        document.getElementById('btn-load-example').addEventListener('click', () => {
            this.loadExampleData();
        });

        document.getElementById('btn-load-insufficient').addEventListener('click', () => {
            this.loadInsufficientCapacityData();
        });

        document.getElementById('btn-add-classroom').addEventListener('click', () => {
            this.addClassroomInput();
        });
    }

    loadExampleData() {
        document.getElementById('students').value = getSampleStudentsText();

        const classroomsContainer = document.getElementById('classrooms-container');
        classroomsContainer.innerHTML = '';

        const sampleClassrooms = getSampleClassrooms();
        for (const classroom of sampleClassrooms) {
            this.addClassroomInput(classroom);
        }

        this.updateClassroomDeleteButtons();
        alert('正常示例数据已加载！\n\n学生数: 36人\n教室容量: 112座位\n\n点击"开始排座"查看结果。');
    }

    loadInsufficientCapacityData() {
        document.getElementById('students').value = getInsufficientCapacitySampleText();

        const classroomsContainer = document.getElementById('classrooms-container');
        classroomsContainer.innerHTML = '';

        const sampleClassrooms = getInsufficientCapacitySampleClassrooms();
        for (const classroom of sampleClassrooms) {
            this.addClassroomInput(classroom);
        }

        this.updateClassroomDeleteButtons();
        alert('容量不足示例数据已加载！\n\n学生数: 150人\n教室容量: 112座位\n缺少座位: 38个\n\n点击"开始排座"查看未安排学生名单。');
    }

    addClassroomInput(initialData = null) {
        const classroomsContainer = document.getElementById('classrooms-container');
        const classroomItem = document.createElement('div');
        classroomItem.className = 'classroom-item';

        const name = initialData ? initialData.name : `考场${classroomsContainer.children.length + 1}`;
        const rows = initialData ? initialData.rows : 8;
        const cols = initialData ? initialData.cols : 8;

        classroomItem.innerHTML = `
            <input type="text" class="classroom-name" placeholder="教室名称" value="${name}">
            <input type="number" class="classroom-rows" placeholder="行数" min="1" value="${rows}">
            <input type="number" class="classroom-cols" placeholder="列数" min="1" value="${cols}">
            <button class="btn-remove-classroom">删除</button>
        `;

        const deleteBtn = classroomItem.querySelector('.btn-remove-classroom');
        deleteBtn.addEventListener('click', () => {
            this.removeClassroomInput(classroomItem);
        });

        classroomsContainer.appendChild(classroomItem);
        this.updateClassroomDeleteButtons();
    }

    removeClassroomInput(classroomItem) {
        classroomItem.remove();
        this.updateClassroomDeleteButtons();
    }

    updateClassroomDeleteButtons() {
        const classroomsContainer = document.getElementById('classrooms-container');
        const deleteButtons = classroomsContainer.querySelectorAll('.btn-remove-classroom');
        
        if (deleteButtons.length <= 1) {
            deleteButtons[0].disabled = true;
        } else {
            deleteButtons.forEach(btn => {
                btn.disabled = false;
            });
        }
    }

    collectInput() {
        const studentsText = document.getElementById('students').value;
        const studentsCount = this.scheduler.parseStudents(studentsText);

        this.scheduler.classrooms = [];
        const classroomItems = document.querySelectorAll('.classroom-item');
        
        for (const item of classroomItems) {
            const name = item.querySelector('.classroom-name').value.trim() || '未命名考场';
            const rows = parseInt(item.querySelector('.classroom-rows').value) || 8;
            const cols = parseInt(item.querySelector('.classroom-cols').value) || 8;

            const classroom = new Classroom(name, rows, cols);
            this.scheduler.addClassroom(classroom);
        }

        return {
            studentsCount,
            classroomsCount: this.scheduler.classrooms.length
        };
    }

    generateSchedule() {
        const inputInfo = this.collectInput();

        if (inputInfo.studentsCount === 0) {
            alert('请输入学生名单！');
            return;
        }

        if (inputInfo.classroomsCount === 0) {
            alert('请添加至少一个教室！');
            return;
        }

        const result = seatAlgorithm.schedule(this.scheduler);
        this.lastResult = result;

        if (!result.success) {
            alert('排座失败：\n' + result.errors.join('\n'));
            return;
        }

        if (result.results) {
            this.validationReport = seatAlgorithm.generateValidationReport(
                this.scheduler,
                result.results
            );
        }

        this.displayResults(result.results);
    }

    displayResults(results) {
        this.hideAllResultSections();
        this.updateStats(results);
        this.displayCapacityWarning(results);
        this.displayValidationReport();
        this.displayClassroomResults(results);
        this.displayUnassigned(results);
        document.getElementById('validation-report-section').classList.remove('hidden');
    }

    hideAllResultSections() {
        document.getElementById('capacity-warning').classList.add('hidden');
        document.getElementById('validation-report-section').classList.add('hidden');
        document.getElementById('unassigned-section').classList.add('hidden');
        document.getElementById('conflicts-details-section').classList.add('hidden');
        document.getElementById('no-conflicts-section').classList.add('hidden');
    }

    updateStats(results) {
        document.getElementById('stat-total-students').textContent = results.totalStudents;
        document.getElementById('stat-total-capacity').textContent = results.totalCapacity;
        document.getElementById('stat-assigned').textContent = results.stats.totalAssigned;
        document.getElementById('stat-unassigned').textContent = results.stats.totalUnassigned;
        
        const conflictsElement = document.getElementById('stat-conflicts');
        conflictsElement.textContent = results.stats.conflicts.sameClassAdjacent;
        
        if (results.stats.conflicts.sameClassAdjacent > 0) {
            conflictsElement.classList.add('warning');
            conflictsElement.classList.remove('success');
        } else {
            conflictsElement.classList.add('success');
            conflictsElement.classList.remove('warning');
        }

        const unassignedElement = document.getElementById('stat-unassigned');
        if (results.stats.totalUnassigned > 0) {
            unassignedElement.classList.add('warning');
            unassignedElement.classList.remove('success');
        } else {
            unassignedElement.classList.add('success');
            unassignedElement.classList.remove('warning');
        }
    }

    displayCapacityWarning(results) {
        const capacityWarning = document.getElementById('capacity-warning');
        const warningText = document.getElementById('capacity-warning-text');

        if (results.totalCapacity < results.totalStudents) {
            const shortage = results.totalStudents - results.totalCapacity;
            warningText.textContent = `教室容量不足！总座位数: ${results.totalCapacity}，学生总数: ${results.totalStudents}，缺少 ${shortage} 个座位。共有 ${results.stats.totalUnassigned} 名学生无法被安排。`;
            capacityWarning.classList.remove('hidden');
        } else {
            capacityWarning.classList.add('hidden');
        }
    }

    displayValidationReport() {
        if (!this.validationReport) return;

        const report = this.validationReport;

        this.displayConflictsDetails(report);
        this.displaySubjectDistribution(report);
    }

    displayConflictsDetails(report) {
        const conflictsSection = document.getElementById('conflicts-details-section');
        const noConflictsSection = document.getElementById('no-conflicts-section');
        const conflictsList = document.getElementById('conflicts-details-list');

        if (report.sameClassConflicts.total === 0) {
            noConflictsSection.classList.remove('hidden');
            conflictsSection.classList.add('hidden');
            return;
        }

        conflictsSection.classList.remove('hidden');
        noConflictsSection.classList.add('hidden');
        conflictsList.innerHTML = '';

        for (const conflict of report.sameClassConflicts.details) {
            const conflictItem = document.createElement('div');
            conflictItem.className = 'conflict-item';

            const header = document.createElement('div');
            header.className = 'conflict-item-header';
            header.textContent = `${conflict.classroom} - ${conflict.className} 冲突`;

            const details = document.createElement('div');
            details.className = 'conflict-item-details';
            details.innerHTML = `
                <span>📍 座位1: ${conflict.seat1.row}行${conflict.seat1.col}列 - ${conflict.seat1.student.name}</span>
                <span>📍 座位2: ${conflict.seat2.row}行${conflict.seat2.col}列 - ${conflict.seat2.student.name}</span>
            `;

            conflictItem.appendChild(header);
            conflictItem.appendChild(details);
            conflictsList.appendChild(conflictItem);
        }
    }

    displaySubjectDistribution(report) {
        const container = document.getElementById('subject-distribution-content');
        container.innerHTML = '';

        const overviewDiv = document.createElement('div');
        overviewDiv.className = 'subject-distribution-overview';

        const overviewTitle = document.createElement('div');
        overviewTitle.className = 'subject-overview-title';
        overviewTitle.textContent = '📈 整体分布：';
        overviewDiv.appendChild(overviewTitle);

        const overviewList = document.createElement('div');
        overviewList.className = 'subject-overview-list';

        for (const [subject, data] of Object.entries(report.subjectDistribution.overall)) {
            const item = document.createElement('div');
            item.className = 'subject-overview-item';
            item.innerHTML = `
                <span class="subject-name">${subject}</span>
                <span class="subject-count">${data.count}人 (${data.percentage})</span>
            `;
            overviewList.appendChild(item);
        }
        overviewDiv.appendChild(overviewList);
        container.appendChild(overviewDiv);

        for (const classroomDist of report.subjectDistribution.perClassroom) {
            if (classroomDist.totalStudents === 0) continue;

            const classroomDiv = document.createElement('div');
            classroomDiv.className = 'classroom-subject-distribution';

            const title = document.createElement('div');
            title.className = 'classroom-subject-title';
            title.textContent = `🏫 ${classroomDist.classroom} (${classroomDist.totalStudents}人)`;
            classroomDiv.appendChild(title);

            const list = document.createElement('div');
            list.className = 'classroom-subject-list';

            for (const subject of classroomDist.subjects) {
                const item = document.createElement('div');
                item.className = 'classroom-subject-item';
                item.innerHTML = `📚 ${subject.subject}: ${subject.count}人 (${subject.percentage})`;
                list.appendChild(item);
            }
            classroomDiv.appendChild(list);
            container.appendChild(classroomDiv);
        }
    }

    displayClassroomResults(results) {
        const container = document.getElementById('classroom-results');
        container.innerHTML = '';

        for (const classroomResult of results.classrooms) {
            if (classroomResult.assigned === 0) continue;

            const classroomDiv = document.createElement('div');
            classroomDiv.className = 'classroom-result';

            const header = document.createElement('h3');
            header.textContent = classroomResult.name;
            classroomDiv.appendChild(header);

            const statsDiv = document.createElement('div');
            statsDiv.className = 'classroom-stats';
            
            let conflictText = classroomResult.conflicts.sameClassAdjacent > 0 
                ? `<span style="color: #dc3545;">冲突: ${classroomResult.conflicts.sameClassAdjacent} 处</span>`
                : `<span style="color: #28a745;">冲突: 0 处 ✓</span>`;

            statsDiv.innerHTML = `
                <span>容量: ${classroomResult.capacity}</span>
                <span>已安排: ${classroomResult.assigned}</span>
                ${conflictText}
            `;
            classroomDiv.appendChild(statsDiv);

            const gridDiv = document.createElement('div');
            gridDiv.className = 'seat-grid';

            for (let r = 0; r < classroomResult.rows; r++) {
                const rowDiv = document.createElement('div');
                rowDiv.className = 'seat-row';

                for (let c = 0; c < classroomResult.cols; c++) {
                    const seat = classroomResult.seats[r][c];
                    const seatDiv = document.createElement('div');
                    
                    let seatClass = 'seat ' + (seat.isOccupied ? 'occupied' : 'empty');
                    
                    if (seat.isOccupied && this.hasAdjacentConflict(seat, r, c, classroomResult)) {
                        seatDiv.style.backgroundColor = '#f8d7da';
                        seatDiv.style.borderColor = '#f5c6cb';
                    }

                    seatDiv.className = seatClass;

                    if (seat.isOccupied && seat.student) {
                        seatDiv.innerHTML = `
                            <div class="name">${seat.student.name}</div>
                            <div class="info">${seat.student.className}</div>
                        `;
                        seatDiv.title = `科目: ${seat.student.subject}\n班级: ${seat.student.className}\n座位: ${r + 1}行${c + 1}列`;
                    } else {
                        seatDiv.innerHTML = `<div class="name">空</div>`;
                    }

                    rowDiv.appendChild(seatDiv);
                }

                gridDiv.appendChild(rowDiv);
            }

            classroomDiv.appendChild(gridDiv);

            const classDistDiv = document.createElement('div');
            classDistDiv.className = 'class-distribution';
            classDistDiv.innerHTML = `<h4>班级分布:</h4>`;
            const classList = document.createElement('ul');
            for (const [className, count] of Object.entries(classroomResult.classDistribution)) {
                const li = document.createElement('li');
                li.textContent = `${className}: ${count}人`;
                classList.appendChild(li);
            }
            classDistDiv.appendChild(classList);
            classroomDiv.appendChild(classDistDiv);

            const subjectDistDiv = document.createElement('div');
            subjectDistDiv.className = 'subject-distribution';
            subjectDistDiv.innerHTML = `<h4>科目分布:</h4>`;
            const subjectList = document.createElement('ul');
            for (const [subject, count] of Object.entries(classroomResult.subjectDistribution)) {
                const li = document.createElement('li');
                li.textContent = `${subject}: ${count}人`;
                subjectList.appendChild(li);
            }
            subjectDistDiv.appendChild(subjectList);
            classroomDiv.appendChild(subjectDistDiv);

            container.appendChild(classroomDiv);
        }
    }

    hasAdjacentConflict(seat, row, col, classroomResult) {
        if (!seat.isOccupied || !seat.student) return false;

        const directions = [
            [-1, 0], [1, 0], [0, -1], [0, 1],
            [-1, -1], [-1, 1], [1, -1], [1, 1]
        ];

        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (newRow >= 0 && newRow < classroomResult.rows && 
                newCol >= 0 && newCol < classroomResult.cols) {
                const adjacentSeat = classroomResult.seats[newRow][newCol];
                if (adjacentSeat.isOccupied && adjacentSeat.student && 
                    adjacentSeat.student.className === seat.student.className) {
                    return true;
                }
            }
        }

        return false;
    }

    displayUnassigned(results) {
        const unassignedSection = document.getElementById('unassigned-section');
        const unassignedSummary = document.getElementById('unassigned-summary');
        const unassignedList = document.getElementById('unassigned-list');

        if (results.unassigned.length === 0) {
            unassignedSection.classList.add('hidden');
            return;
        }

        unassignedSection.classList.remove('hidden');
        unassignedSummary.textContent = `共有 ${results.unassigned.length} 名学生因教室容量不足未能安排座位。请增加教室或减少学生数量。`;
        unassignedList.innerHTML = '';

        let index = 1;
        for (const student of results.unassigned) {
            const studentDiv = document.createElement('div');
            studentDiv.className = 'unassigned-student';
            studentDiv.innerHTML = `
                <span class="student-name">${index}. ${student.name}</span>
                <span class="student-info">(${student.className}, ${student.subject})</span>
            `;
            unassignedList.appendChild(studentDiv);
            index++;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new App();
});
