import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { logEvent } from '@/lib/security/logger';

export async function GET(req: NextRequest) {
  const user = await getSessionUser(req);
  const courses = await db.getCourses();

  // Annotate courses with enrollment status if user is student
  const enrollments = user ? await db.getUserEnrollments(user.id) : [];
  const enrolledIds = new Set(enrollments.map((e) => e.courseId));

  const enriched = courses.map((c) => ({
    ...c,
    isEnrolled: enrolledIds.has(c.id),
    isInstructor: user ? c.instructorId === user.id : false,
  }));

  return NextResponse.json({ courses: enriched });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser(req);

  if (!user || (user.role !== 'admin' && user.role !== 'instructor')) {
    return NextResponse.json(
      { error: 'Unauthorized: Only administrators and instructors can create courses.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { code, title, description, category, term } = body;

    if (!code || !title) {
      return NextResponse.json({ error: 'Course code and title are required.' }, { status: 400 });
    }

    const courseId = `course_${code.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now().toString().slice(-4)}`;

    const newCourse = await db.addCourse({
      id: courseId,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      description: description?.trim() || '',
      instructorId: user.id,
      instructorName: user.name,
      category: category?.trim() || 'General Studies',
      term: term?.trim() || 'Spring 2025',
      bannerGradient: 'from-orange-600 via-amber-600 to-stone-900',
      isPublished: true,
      enrolledStudentsCount: 0,
      filesCount: 0,
      createdAt: new Date().toISOString(),
    });

    logEvent('INFO', 'CREATE_COURSE', {
      userId: user.id,
      details: { courseId: newCourse.id, code: newCourse.code },
    });

    await db.addAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_COURSE',
      resourceType: 'COURSE',
      resourceId: newCourse.id,
      details: `Created new course: ${newCourse.code} - ${newCourse.title}`,
    });

    return NextResponse.json({ success: true, course: newCourse }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed to create course' }, { status: 500 });
  }
}
