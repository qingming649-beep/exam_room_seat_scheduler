class SeatAssignmentAlgorithm {
    constructor() {
        this.maxAttempts = 100;
    }

    schedule(scheduler) {
        const validation = scheduler.validateInput();
        if (validation.hasErrors) {
            return {
                success: false,
                errors: validation.errors,
                warnings: validation.warnings,
                results: null
            };
        }

        const totalCapacity = scheduler.getTotalCapacity();
        const unassigned = [];
        const assignedStudents = [];
        const results = {
            totalStudents: scheduler.students.length,
            totalCapacity: totalCapacity,
            classrooms: [],
            unassigned: [],
            stats: {
                totalAssigned: 0,
                totalUnassigned: 0,
                classroomsUsed: 0,
                conflicts: {
                    sameClassAdjacent: 0,
                    sameSubjectClustered: 0
                }
            }
        };

        for (const classroom of scheduler.classrooms) {
            const classroomResult = this.scheduleClassroom(
                classroom,
                scheduler.students,
                assignedStudents
            );

            results.classrooms.push({
                name: classroom.name,
                rows: classroom.rows,
                cols: classroom.cols,
                capacity: classroom.capacity,
                assigned: classroomResult.assignedCount,
                seats: classroom.seats,
                classDistribution: classroom.getClassDistribution(),
                subjectDistribution: classroom.getSubjectDistribution(),
                conflicts: classroomResult.conflicts
            });

            if (classroomResult.assignedCount > 0) {
                results.stats.classroomsUsed++;
            }

            for (const student of classroomResult.assignedStudents) {
                if (!assignedStudents.find(s => s.id === student.id)) {
                    assignedStudents.push(student);
                }
            }
        }

        for (const student of scheduler.students) {
            if (!assignedStudents.find(s => s.id === student.id)) {
                unassigned.push(student);
            }
        }

        results.unassigned = unassigned;
        results.stats.totalAssigned = assignedStudents.length;
        results.stats.totalUnassigned = unassigned.length;

        for (const classroomResult of results.classrooms) {
            results.stats.conflicts.sameClassAdjacent += classroomResult.conflicts.sameClassAdjacent;
            results.stats.conflicts.sameSubjectClustered += classroomResult.conflicts.sameSubjectClustered;
        }

        return {
            success: true,
            errors: [],
            warnings: validation.warnings,
            results: results
        };
    }

    scheduleClassroom(classroom, allStudents, alreadyAssigned) {
        const assignedStudents = [];
        let assignedCount = 0;
        const availableSeats = classroom.getAvailableSeats();
        
        const unassignedStudents = allStudents.filter(
            student => !alreadyAssigned.find(s => s.id === student.id)
        );

        const orderedSeats = this.orderSeats(availableSeats, classroom);
        const orderedStudents = this.orderStudents(unassignedStudents);

        const maxToAssign = Math.min(availableSeats.length, unassignedStudents.length);
        const tempAssignments = [];

        for (let i = 0; i < maxToAssign; i++) {
            const student = orderedStudents[i % orderedStudents.length];
            
            if (assignedStudents.find(s => s.id === student.id)) {
                continue;
            }

            const bestSeat = this.findBestSeat(
                orderedSeats,
                student,
                tempAssignments,
                classroom
            );

            if (bestSeat) {
                if (classroom.assignStudent(bestSeat.row, bestSeat.col, student)) {
                    assignedStudents.push(student);
                    assignedCount++;
                    tempAssignments.push({
                        row: bestSeat.row,
                        col: bestSeat.col,
                        student: student
                    });

                    const seatIndex = orderedSeats.findIndex(
                        s => s.row === bestSeat.row && s.col === bestSeat.col
                    );
                    if (seatIndex !== -1) {
                        orderedSeats.splice(seatIndex, 1);
                    }
                }
            }
        }

        const conflicts = this.detectConflicts(classroom);

        return {
            assignedCount,
            assignedStudents,
            conflicts
        };
    }

    orderSeats(availableSeats, classroom) {
        return [...availableSeats].sort((a, b) => {
            const distanceA = this.getDistanceFromCorner(a, classroom);
            const distanceB = this.getDistanceFromCorner(b, classroom);
            return distanceA - distanceB;
        });
    }

    getDistanceFromCorner(seat, classroom) {
        const centerRow = (classroom.rows - 1) / 2;
        const centerCol = (classroom.cols - 1) / 2;
        return Math.sqrt(
            Math.pow(seat.row - centerRow, 2) + 
            Math.pow(seat.col - centerCol, 2)
        );
    }

    orderStudents(students) {
        const classGroups = {};
        for (const student of students) {
            if (!classGroups[student.className]) {
                classGroups[student.className] = [];
            }
            classGroups[student.className].push(student);
        }

        const classNames = Object.keys(classGroups).sort((a, b) => 
            classGroups[b].length - classGroups[a].length
        );

        const result = [];
        const maxGroupSize = Math.max(...classNames.map(name => classGroups[name].length));

        for (let i = 0; i < maxGroupSize; i++) {
            for (const className of classNames) {
                if (classGroups[className][i]) {
                    result.push(classGroups[className][i]);
                }
            }
        }

        return result;
    }

    findBestSeat(availableSeats, student, tempAssignments, classroom) {
        let bestSeat = null;
        let bestScore = -Infinity;

        for (const seat of availableSeats) {
            const score = this.evaluateSeat(seat, student, tempAssignments, classroom);
            if (score > bestScore) {
                bestScore = score;
                bestSeat = seat;
            }
        }

        return bestSeat;
    }

    evaluateSeat(seat, student, tempAssignments, classroom) {
        let score = 100;

        const adjacentStudents = this.getAdjacentStudents(
            seat.row,
            seat.col,
            tempAssignments,
            classroom
        );

        for (const adjacent of adjacentStudents) {
            if (adjacent.className === student.className) {
                score -= 50;
            }
            if (adjacent.subject === student.subject) {
                score -= 10;
            }
        }

        const sameSubjectInArea = this.countSameSubjectInArea(
            seat.row,
            seat.col,
            student.subject,
            tempAssignments,
            classroom
        );
        score -= sameSubjectInArea * 5;

        if (score < 0) {
            score = 0;
        }

        return score;
    }

    getAdjacentStudents(row, col, tempAssignments, classroom) {
        const adjacent = [];
        const directions = [
            [-1, 0], [1, 0], [0, -1], [0, 1],
            [-1, -1], [-1, 1], [1, -1], [1, 1]
        ];

        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (newRow >= 0 && newRow < classroom.rows && 
                newCol >= 0 && newCol < classroom.cols) {
                const seat = classroom.seats[newRow][newCol];
                if (seat.isOccupied && seat.student) {
                    adjacent.push(seat.student);
                }

                const tempAssignment = tempAssignments.find(
                    a => a.row === newRow && a.col === newCol
                );
                if (tempAssignment) {
                    adjacent.push(tempAssignment.student);
                }
            }
        }

        return adjacent;
    }

    countSameSubjectInArea(row, col, subject, tempAssignments, classroom) {
        let count = 0;
        const range = 2;

        for (let r = row - range; r <= row + range; r++) {
            for (let c = col - range; c <= col + range; c++) {
                if (r >= 0 && r < classroom.rows && c >= 0 && c < classroom.cols) {
                    if (r === row && c === col) continue;

                    const seat = classroom.seats[r][c];
                    if (seat.isOccupied && seat.student && seat.student.subject === subject) {
                        count++;
                    }

                    const tempAssignment = tempAssignments.find(
                        a => a.row === r && a.col === c
                    );
                    if (tempAssignment && tempAssignment.student.subject === subject) {
                        count++;
                    }
                }
            }
        }

        return count;
    }

    detectConflicts(classroom) {
        const conflicts = {
            sameClassAdjacent: 0,
            sameSubjectClustered: 0,
            sameClassAdjacentDetails: [],
            sameSubjectClusteredDetails: []
        };

        const occupiedSeats = classroom.getOccupiedSeats();
        const processedPairs = new Set();

        for (const seat of occupiedSeats) {
            const adjacentSeats = classroom.getAdjacentSeats(seat.row, seat.col);
            
            for (const adjacent of adjacentSeats) {
                if (adjacent.isOccupied && adjacent.student) {
                    const pairKey1 = `${seat.student.id}-${adjacent.student.id}`;
                    const pairKey2 = `${adjacent.student.id}-${seat.student.id}`;
                    
                    if (processedPairs.has(pairKey1) || processedPairs.has(pairKey2)) {
                        continue;
                    }

                    if (adjacent.student.className === seat.student.className) {
                        conflicts.sameClassAdjacent++;
                        conflicts.sameClassAdjacentDetails.push({
                            classroom: classroom.name,
                            seat1: {
                                row: seat.row + 1,
                                col: seat.col + 1,
                                student: seat.student
                            },
                            seat2: {
                                row: adjacent.row + 1,
                                col: adjacent.col + 1,
                                student: adjacent.student
                            },
                            className: seat.student.className
                        });
                        processedPairs.add(pairKey1);
                        processedPairs.add(pairKey2);
                    }
                }
            }
        }

        return conflicts;
    }

    generateValidationReport(scheduler, results) {
        const report = {
            timestamp: new Date().toLocaleString('zh-CN'),
            overview: {
                totalStudents: results.totalStudents,
                totalCapacity: results.totalCapacity,
                totalAssigned: results.stats.totalAssigned,
                totalUnassigned: results.stats.totalUnassigned,
                capacitySufficient: results.totalCapacity >= results.totalStudents
            },
            sameClassConflicts: {
                total: results.stats.conflicts.sameClassAdjacent,
                details: []
            },
            subjectDistribution: {
                overall: {},
                perClassroom: []
            },
            unassignedStudents: results.unassigned.map(student => ({
                name: student.name,
                className: student.className,
                subject: student.subject,
                display: student.toString()
            }))
        };

        const overallSubjects = {};
        for (const classroomResult of results.classrooms) {
            for (const [subject, count] of Object.entries(classroomResult.subjectDistribution)) {
                overallSubjects[subject] = (overallSubjects[subject] || 0) + count;
            }

            const classroomDist = {
                classroom: classroomResult.name,
                totalStudents: classroomResult.assigned,
                subjects: []
            };

            for (const [subject, count] of Object.entries(classroomResult.subjectDistribution)) {
                const percentage = classroomResult.assigned > 0 
                    ? ((count / classroomResult.assigned) * 100).toFixed(1) 
                    : '0.0';
                classroomDist.subjects.push({
                    subject: subject,
                    count: count,
                    percentage: percentage + '%'
                });
            }
            report.subjectDistribution.perClassroom.push(classroomDist);

            if (classroomResult.conflicts && classroomResult.conflicts.sameClassAdjacentDetails) {
                report.sameClassConflicts.details = report.sameClassConflicts.details.concat(
                    classroomResult.conflicts.sameClassAdjacentDetails
                );
            }
        }

        for (const [subject, count] of Object.entries(overallSubjects)) {
            const totalStudents = results.stats.totalAssigned;
            const percentage = totalStudents > 0 
                ? ((count / totalStudents) * 100).toFixed(1) 
                : '0.0';
            report.subjectDistribution.overall[subject] = {
                count: count,
                percentage: percentage + '%'
            };
        }

        return report;
    }
}

const seatAlgorithm = new SeatAssignmentAlgorithm();
