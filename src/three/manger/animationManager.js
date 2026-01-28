import gsap from 'gsap';

// 动画队列管理器
class AnimationManager {
    constructor() {
        this.animations = new Map(); // 存储所有动画实例
        this.pausedAnimations = new Set(); // 存储暂停的动画ID
    }

    // 添加动画到队列
    addAnimation(id, animation, context = {}) {
        this.animations.set(id, {
            animation: animation,
            context: context,
            status: 'running',
            createdAt: Date.now()
        });
        
        // 监听动画完成事件
        animation.eventCallback("onComplete", () => {
            this.removeAnimation(id);
        });
        
        animation.eventCallback("onPause", () => {
            this.pausedAnimations.add(id);
        });
        
        animation.eventCallback("onResume", () => {
            this.pausedAnimations.delete(id);
        });
        
        return id;
    }

    // 启动动画
    startAnimation(id) {
        const anim = this.animations.get(id);
        if (anim) {
            anim.animation.play();
            anim.status = 'running';
            this.pausedAnimations.delete(id);
        }
    }

    // 暂停动画
    pauseAnimation(id) {
        const anim = this.animations.get(id);
        if (anim) {
            anim.animation.pause();
            anim.status = 'paused';
            this.pausedAnimations.add(id);
        }
    }

    // 停止动画
    stopAnimation(id) {
        const anim = this.animations.get(id);
        if (anim) {
            // 杀死整个timeline，包括所有子动画
            anim.animation.kill();
            
            // 清理与context相关的补间动画
            if (anim.context) {
                gsap.killTweensOf(anim.context);
            }
            
            // 从管理列表中移除
            this.animations.delete(id);
            this.pausedAnimations.delete(id);
        }
    }

    // 恢复动画
    resumeAnimation(id) {
        const anim = this.animations.get(id);
        if (anim) {
            anim.animation.resume();
            anim.status = 'running';
            this.pausedAnimations.delete(id);
        }
    }

    // 停止所有动画
    stopAllAnimations() {
        this.animations.forEach((anim, id) => {
            gsap.killTweensOf(anim.context);
            anim.animation.kill();
        });
        this.animations.clear();
        this.pausedAnimations.clear();
    }

    // 暂停所有动画
    pauseAllAnimations() {
        this.animations.forEach((anim, id) => {
            anim.animation.pause();
            anim.status = 'paused';
            this.pausedAnimations.add(id);
        });
    }

    // 恢复所有动画
    resumeAllAnimations() {
        this.pausedAnimations.forEach(id => {
            const anim = this.animations.get(id);
            if (anim) {
                anim.animation.resume();
                anim.status = 'running';
            }
        });
        this.pausedAnimations.clear();
    }

    // 根据上下文查找动画
    findAnimationsByContext(context) {
        const found = [];
        this.animations.forEach((anim, id) => {
            if (anim.context === context || 
                (anim.context.containerId && anim.context.containerId === context.containerId) ||
                (anim.context.equipmentId && anim.context.equipmentId === context.equipmentId)) {
                found.push({ id, animation: anim });
            }
        });
        return found;
    }

    // 移除动画
    removeAnimation(id) {
        this.animations.delete(id);
        this.pausedAnimations.delete(id);
    }

    // 获取动画状态
    getAnimationStatus(id) {
        const anim = this.animations.get(id);
        return anim ? anim.status : 'not_found';
    }

    // 获取所有动画
    getAllAnimations() {
        return Array.from(this.animations.entries());
    }

    // 获取动画数量
    getAnimationCount() {
        return this.animations.size;
    }

    // 获取暂停的动画数量
    getPausedAnimationCount() {
        return this.pausedAnimations.size;
    }
}

// 导出单例实例
const animationManager = new AnimationManager();
export default animationManager;
