import json, sys, traceback, contextlib, io
p=json.loads(payload)

def simulate(s, code):
    events=[]
    env={}
    steps=0
    def emit(**kw):
        if len(events)>=2500: raise RuntimeError("Лимит 2500 действий. Проверь цикл.")
        f=sys._getframe()
        while f and f.f_code.co_filename!="main.py": f=f.f_back
        events.append(dict(**kw,line=f.f_lineno if f else 0))
    class Output(io.StringIO):
        total=0
        def write(self,t):
            self.total+=len(t)
            if self.total>12000: raise RuntimeError("Слишком много вывода")
            if t: emit(log=t)
            return len(t)
    def check(ok,msg):
        if not ok: raise ValueError(msg)
    def integer(v,n):
        check(type(v)==int and 0<=v<n,f"Нужно целое число от 0 до {n-1}")
    def color(c):
        check(c in ('red','gold','blue','green'),"Цвет: red, gold, blue или green")
    k=s['k']
    if k=='snow':
        grid=list(map(list,s['grid']))
        n=len(grid)
        x=y=0
        dirs={'N':(0,1),'S':(0,-1),'E':(1,0),'W':(-1,0)}
        def dest(d):
            check(d in dirs,"Проверь направление")
            a,b=dirs[d]
            return x+a,y+b
        def can_move(d):
            a,b=dest(d)
            return 0<=a<n and 0<=b<n and grid[b][a]!='#'
        def move(d):
            nonlocal x,y,steps
            ok=can_move(d)
            if ok: x,y=dest(d)
            steps+=1
            emit(pos=[x,y],hit=not ok,face=d)
            return ok
        def depth(): return int(grid[y][x])
        def clear():
            grid[y][x]=str(max(0,depth()-1))
            emit(dig=[x,y,depth()])
        env.update(North='N',South='S',West='W',East='E',move=move,can_move=can_move,clear_snow=clear,has_snow=lambda:depth()>0,get_x=lambda:x,get_y=lambda:y,get_size=lambda:n,get_snow_depth=depth)
        def result():
            left=sum(int(c) for r in grid for c in r if c!='#')
            if left:return f"Осталось слоёв снега: {left}. Попыток шага: {steps}."
            if s.get('home') and (x or y):return "Вернись в (0, 0)."
            if steps>s['limit']:return f"Попыток шага: {steps}. Сократи маршрут."
    elif k=='tree':
        target=s['target']
        bulbs=[None]*len(target)
        star=False
        def light(i,c):
            integer(i,len(target)); color(c)
            bulbs[i]=c
            emit(bulb=[i,c])
        def top():
            nonlocal star
            star=True
            emit(star=True)
        env.update(light=light,light_star=top,get_lights_count=lambda:len(target))
        def result():
            for i,c in enumerate(target):
                if bulbs[i]!=c:return f"Проверь лампу {i}. Ожидается {c}."
            if not star:return "Осталась звезда!"
    elif k=='factory':
        a=s['a']
        idx=0
        wrong=[]
        answer=None
        def weight():
            check(idx<len(a),"Лента пуста")
            return a[idx]
        def send(b):
            nonlocal idx
            w=weight()
            integer(b,4)
            if b!=(1 if w>=s.get('threshold',1500) else 2 if w%3==0 else 3):wrong.append(idx)
            idx+=1
            emit(box=b)
        def report(v):
            nonlocal answer
            answer=v
            emit(report=str(v)[:20])
        pairs=[u+v for u,v in zip(a,a[1:]) if (u>s.get('threshold',1500))!=(v>s.get('threshold',1500))]
        env.update(has_gift=lambda:idx<len(a),get_weight=weight,send=send,report=report,weights=lambda:a.copy())
        def result():
            if s.get('pairs'):
                if answer!=(len(pairs),max(pairs,default=0)):return "Проверь пары, границу веса и формат кортежа."
            elif wrong:return f"Ошибка сортировки. Индекс первой коробки: {wrong[0]}."
            elif idx<len(a):return "На ленте остались подарки."
    elif k=='delivery':
        low,high,need=s['low'],s['high'],s['twos']
        def digits(n):
            result=''
            while n:
                n,d=divmod(n,3)
                result=str(d)+result
            return result
        remaining={n for n in range(low,high+1) if digits(n).count('2')==need}
        def deliver(n):
            check(type(n)==int and low<=n<=high,f"Нужен целый номер дома от {low} до {high}.")
            code=digits(n)
            count=code.count('2')
            if count!=need:
                emit(address=n,invalid=True)
                raise ValueError(f"Дом {n}: в записи {code} по основанию 3 двоек {count}, нужно {need}.")
            check(n in remaining,f"В дом {n} подарок уже доставлен.")
            remaining.remove(n)
            emit(address=n)
        env.update(deliver=deliver,get_bounds=lambda:(low,high),get_target=lambda:need)
        def result():
            if remaining:return f"Проверь перебор: пропущено домов — {len(remaining)}. Включи обе границы."
    elif k=='road':
        city='A'
        fuel=s['fuel']
        graph={c:{} for c in 'ABCDEF'}
        for u,v,t in s['roads']:
            graph[u][v]=graph[v][u]=t
        def travel(v):
            nonlocal city,fuel
            check(v in graph[city],"Нет такой дороги")
            fuel-=graph[city][v]
            check(fuel>=0,"Закончилось топливо")
            city=v
            emit(city=v,fuel=fuel)
        env.update(travel=travel,get_map=lambda:{c:r.copy() for c,r in graph.items()},get_fuel=lambda:fuel)
        def result():
            if city!='F':return "Доедь до F."
    elif k=='clock':
        def result():
            for t in s.get('times',(s['t'],0,59,60,3599,3600,86399,86400,90125)):
                if env['clock'](t)!=(t//3600%24,t//60%60,t%60):return f"Проверь clock({t})."
            emit(tick=True)
    else:
        bursts=[]
        time=0
        def fire(x,y,c,size):
            color(c);integer(x,101);integer(y,101);integer(size,6)
            check(size>0,"Размер 1–5")
            bursts.append((time,x,y,c,size))
            emit(fire=[x,y,c,size])
        def wait(sec):
            nonlocal time
            check(0<sec<=3,"Пауза до 3 секунд")
            time=round(time+sec,4)
            emit(delay=sec)
        env.update(firework=fire,wait=wait)
        def result():
            b=set(bursts)
            if len({t for t,*_ in b})<s.get("waves",3) or len({c for _,_,_,c,_ in b})<s.get("colors",3) or any(x==50 or (t,100-x,y,c,r) not in b for t,x,y,c,r in b):return "Нужны зеркальные пары в каждой волне, нужное число цветов и паузы между волнами."
    try:
        with contextlib.redirect_stdout(Output()):
            exec(compile(code,'main.py','exec'),env)
            msg=result()
        return dict(events=events,msg=msg)
    except BaseException as e:
        lines=[f.lineno for f in traceback.extract_tb(e.__traceback__) if f.filename=='main.py']
        line=getattr(e,'lineno',None) or (lines[-1] if lines else 0)
        return dict(events=events,msg=f"Строка {line} · {type(e).__name__}: {str(e)[:300]}",line=line)

out=simulate(p['level'],p['code'])
if not out['msg'] and p['level'].get('alt'):
    other=simulate({**p['level'],**p['level']['alt']},p['code'])
    if other['msg']:out['msg']="Вторая проверка: "+other['msg']
json.dumps(out)
